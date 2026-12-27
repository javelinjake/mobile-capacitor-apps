import type { Box, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { boxesToday, boxPays, boxStage, goodWay, intoBoxes, lazyWay, morningBoxes, stillToLay } from '../src/rules/boxes'
import { isFriday } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { findItem, salePlastic } from '../src/rules/items'
import { totalHeight } from '../src/rules/packing'
import { village } from '../src/rules/village'
import { noteFor } from '../src/story/orders'
import { boxOf, everywhere, fitted, printers, saveWith } from './save-with'

const everyday = village.everyday.map(({ id }) => id)
/** The first of the 60, in order, that are not one of these. */
const parts = (count: number, ...not: string[]) => village.parts.map(({ id }) => id).filter(id => !not.includes(id)).slice(0, count)
const SPECIAL = ['ticket-machine-gear', 'lantern-clips', 'lens-gear']
const large = { id: 'large', kind: 'large' as const, job: null }
/** A Tuesday, with the street open and an empty book, some while after the first few boxes there ever were. */
const tuesday = saveWith({ day: 2, open: ['home', 'street'], place: 'garage', nextBox: 9 })
const waiting = (count: number): Box[] => Array.from({ length: count }, (_, index) => boxOf(`box-${index + 1}`, ['cable-clips', 'dragon-eggs']))
const items = ({ pieces }: Box) => pieces.map(({ item }) => item)
/** Every box from this many mornings running, each with an empty book. */
const mornings = (save: Save, count: number) => Array.from({ length: count }, (_, index) => morningBoxes(village, { ...save, day: save.day + index })).flatMap(({ boxes }) => boxes)

describe('boxes', () => {
  it('come one a morning, and two once 58 repairs are done', () => {
    // 1. Set up: mornings with 0, 28, 57 and 58 parts fitted, none of them the two that bring boxes of their own
    const saves = [0, 28, 57, 58].map(count => ({ ...tuesday, fitted: fitted(...parts(count, 'ticket-machine-gear', 'lantern-clips')) }))

    // 2. Do one thing: count what comes
    const counts = saves.map(save => morningBoxes(village, save).boxes.length)

    // 3. Check: one, still one the morning before, then two
    expect(counts).toEqual([1, 1, 1, 2])
  })

  it('come faster with visitors, and on a Friday once the market is lit', () => {
    // 1. Set up: 29 parts fitted, which is one a day, without either and then with each
    const plain = { ...tuesday, fitted: fitted(...parts(29, ...SPECIAL)) }
    const visitors = { ...plain, fitted: fitted(...parts(28, ...SPECIAL), 'ticket-machine-gear') }
    const market = { ...plain, fitted: fitted(...parts(28, ...SPECIAL), 'lantern-clips') }

    // 2. Do one thing: count what is due on a Tuesday and on a Friday
    const counts = [plain, visitors, market].map(save => [boxesToday(village, save), boxesToday(village, { ...save, day: 5 })])

    // 3. Check: one more for visitors, and two more for the market only on market day
    expect(counts).toEqual([[1, 1], [2, 2], [1, 3]])
  })

  it('stop when five are waiting', () => {
    // 1. Set up: two due this morning, with four waiting and then five
    const busy = { ...tuesday, fitted: fitted(...parts(28, ...SPECIAL), 'ticket-machine-gear'), nextBox: 9 }
    const saves = [4, 5].map(count => ({ ...busy, boxes: waiting(count) }))

    // 2. Do one thing: wake up to each
    const after = saves.map(save => morningBoxes(village, save))

    // 3. Check: one more fits, and then none do
    expect(after.map(({ boxes }) => boxes.length)).toEqual([5, 5])
    expect(after[1]).toBe(saves[1])
  })

  it('wait until you can get out of the garden', () => {
    // 1. Set up: the first evening, with the gate still shut
    const save = saveWith({ minute: 21 * 60 })

    // 2. Do one thing: go to bed, and again with the gate open
    const after = [sleep(village, save), sleep(village, { ...save, open: ['home', 'street'] })]

    // 3. Check: nothing you could not post, and then one
    expect(after.map(({ boxes }) => boxes.length)).toEqual([0, 1])
  })

  it('are the same however often you open the app, and different every day and in every village', () => {
    // 1. Set up: one morning, the same one again, the next, and the same morning in another village
    const save = { ...tuesday, fitted: fitted(...parts(20, ...SPECIAL)), printers: [...printers(2), large] }
    const saves = [save, save, { ...save, day: 3 }, { ...save, seed: 2 }]

    // 2. Do one thing: see what each one brings, and the good way to pack it
    const [first, again, next, other] = saves.map(each => JSON.stringify(morningBoxes(village, each).boxes.map(box => [box, goodWay(village, each, box)])))

    // 3. Check: the first two are the same to the last square, and the others are not
    expect(again).toBe(first)
    expect(new Set([first, next, other]).size).toBe(3)
  })

  it('are all one plastic, of things on your pegboard and everyday things, at their own prices', () => {
    // 1. Set up: thirty parts on the pegboard, one of them made in the wrong plastic, and a large printer
    const save: Save = { ...tuesday, printers: [...printers(2), large], fitted: { ...fitted(...parts(30, ...SPECIAL)), 'cup-hooks': { day: 2, plastic: 'ASA' as const, pieces: 1 } } }

    // 2. Do one thing: collect a hundred mornings of boxes
    const boxes = mornings(save, 100)

    // 3. Check: nothing in any of them is in another plastic, or something you never made, or at another price
    const wrong = boxes.flatMap(({ plastic, pieces }) => pieces.filter(({ item, price }) => salePlastic(village, save, item) !== plastic || price !== findItem(village, item).sells))
    expect(wrong).toEqual([])
    expect(boxes.flatMap(items).filter(item => !everyday.includes(item) && !save.fitted[item])).toEqual([])
    expect(new Set(boxes.map(({ plastic }) => plastic)).size).toBeGreaterThan(3)
    expect(boxes.some(box => box.plastic === 'ASA' && items(box).includes('cup-hooks'))).toBe(true)
  })

  it('begin with one of three things that is hard to get wrong, and are four or five for a while after', () => {
    // 1. Set up: the first week in twenty villages, with only the four things of the house on the pegboard
    const weeks = Array.from({ length: 20 }, (_, index) => ({ ...tuesday, nextBox: 1, seed: index + 1, fitted: fitted(...parts(4)) }))

    // 2. Do one thing: collect the first five boxes in each
    const boxes = weeks.map(save => [2, 3, 4, 5, 6].reduce((now, day) => morningBoxes(village, { ...now, day }), save).boxes.map(box => ({ box, save })))

    // 3. Check: the first goes on one plate just as it comes, three hours high, and every one after it is worth some thought
    const heights = boxes.map(five => five.map(({ box, save }) => [lazyWay(village, save, box), goodWay(village, save, box)].map(totalHeight)))
    expect(boxes.map(five => five.slice(0, 4).map(({ box }) => box.pieces.length))).toEqual(weeks.map(() => [3, 4, 4, 5]))
    expect(boxes.every(([first]) => lazyWay(village, first!.save, first!.box).length === 1)).toBe(true)
    expect(heights.map(([first]) => first)).toEqual(weeks.map(() => [1, 1]))
    expect(heights.flatMap(five => five.slice(1)).filter(([lazy, good]) => good! >= lazy!)).toEqual([])
  })

  it('keep coming with a bigger plate, even to somebody who has hardly had one', () => {
    // 1. Set up: a finished works, and the second, third and fourth boxes there ever were still to come
    const saves = [2, 3, 4].map(nextBox => ({ ...tuesday, nextBox, fitted: fitted(...parts(20, ...SPECIAL)), rewards: ['big-plate' as const] }))

    // 2. Do one thing: wake up on ten mornings with each
    const boxes = saves.map(save => mornings(save, 10))

    // 3. Check: one every morning at the least, and each is still quicker for being packed well. Three things lie down by themselves on a plate that size
    expect(boxes.map(({ length }) => length >= 9)).toEqual([true, true, true])
    const [save] = saves
    expect(boxes.flat().every(box => totalHeight(goodWay(village, save!, box)) < totalHeight(lazyWay(village, save!, box)))).toBe(true)
  })

  it('hold four to seven things, or eleven to thirteen once there is a large printer for them and twenty repairs are done', () => {
    // 1. Set up: thirty parts on the pegboard with only small printers, nineteen with a large one, and thirty with a large one
    const small = { ...tuesday, fitted: fitted(...parts(30, ...SPECIAL)) }
    const withLarge = { ...small, printers: [...printers(2), large] }
    const early = { ...withLarge, fitted: fitted(...parts(19, ...SPECIAL)) }

    // 2. Do one thing: collect a hundred mornings from each
    const [some, few, more] = [small, early, withLarge].map(save => mornings(save, 100))

    // 3. Check: the right number in each, and large ones are only ever in the three plastics that suit them
    const { small: little, large: many } = village.rules.boxes
    const isRight = ({ isLarge, pieces, plastic }: Box) => isLarge
      ? pieces.length >= many.fewest && pieces.length <= many.most && many.plastics.includes(plastic)
      : pieces.length >= little.fewest && pieces.length <= little.most
    expect([...some!, ...few!, ...more!].filter(box => !isRight(box))).toEqual([])
    expect([some, few, more].map(boxes => boxes!.some(({ isLarge }) => isLarge))).toEqual([false, false, true])
  })

  it('have one of everything in that plastic before there are two of anything, when they are small', () => {
    // 1. Set up: thirty parts on the pegboard and only small printers
    const save = { ...tuesday, fitted: fitted(...parts(30, ...SPECIAL)) }
    const kinds = (plastic: Box['plastic']) => new Set([...everyday, ...parts(30, ...SPECIAL)].filter(id => salePlastic(village, save, id) === plastic && !findItem(village, id).big)).size

    // 2. Do one thing: collect a hundred mornings of boxes, and count how many different things are in each
    const boxes = mornings(save, 100).map(box => ({ box, different: new Set(items(box)).size }))

    // 3. Check: as many as there could be, every time
    expect(boxes.filter(({ box, different }) => different !== Math.min(box.pieces.length, kinds(box.plastic)))).toEqual([])
    expect(boxes.some(({ box, different }) => different < box.pieces.length)).toBe(true)
  })

  it('are a few kinds of thing and several of each when they are large, so no two are the same for months', () => {
    // 1. Set up: fifty parts on the pegboard, and a large printer
    const save = { ...tuesday, open: everywhere, fitted: fitted(...parts(50, 'lens-gear')), printers: [...printers(2), large] }
    const { fewestKinds, mostKinds } = village.rules.boxes.large

    // 2. Do one thing: collect the large ones from two hundred mornings
    const boxes = mornings(save, 200).filter(({ isLarge }) => isLarge)

    // 3. Check: five to seven kinds, shared out evenly, and hardly ever the same box as any of the ten before it
    const counts = boxes.map(box => [...new Set(items(box))].map(item => items(box).filter(other => other === item).length))
    expect(boxes.length).toBeGreaterThan(50)
    expect(counts.filter(each => each.length < fewestKinds || each.length > mostKinds || Math.max(...each) - Math.min(...each) > 1)).toEqual([])
    const names = boxes.map(box => items(box).toSorted().join())
    expect(names.filter((name, index) => names.slice(Math.max(0, index - 10), index).includes(name))).toEqual([])
  })

  it('never have a big thing in, because that has a whole plate to itself', () => {
    // 1. Set up: all 60 parts fitted, and a large printer
    const save = { ...tuesday, open: everywhere, fitted: fitted(...parts(60)), printers: [...printers(2), large] }

    // 2. Do one thing: collect two months of mornings
    const ordered = new Set(mornings(save, 60).flatMap(items))

    // 3. Check: plenty of things, and not one of them big
    expect(ordered.size).toBeGreaterThan(30)
    expect([...ordered].filter(id => findItem(village, id).big)).toEqual([])
  })

  it('are always quicker packed well than packed as they come, for 200 mornings running', { timeout: 60_000 }, () => {
    // 1. Set up: 200 mornings, from hardly anything on the pegboard to all of it, with a large printer from the second month
    const saves = Array.from({ length: 200 }, (_, index) => ({
      ...tuesday,
      seed: 1 + index % 7,
      day: 2 + index,
      fitted: fitted(...parts(Math.min(59, Math.floor(index / 2)), 'lens-gear')),
      printers: index > 14 ? [...printers(2), large] : printers(2),
    }))

    // 2. Do one thing: see what each brings, and how high it comes to each way
    const boxes = saves.flatMap(save => morningBoxes(village, save).boxes.map(box => ({ box, good: totalHeight(goodWay(village, save, box)), lazy: totalHeight(lazyWay(village, save, box)) })))

    // 3. Check: there is a box every morning, and turning something over is always worth it
    expect(boxes.length).toBeGreaterThanOrEqual(200)
    expect(boxes.filter(({ good, lazy }) => good >= lazy)).toEqual([])
  })

  it('are measured against the same good way, however long they have been waiting', () => {
    // 1. Set up: twenty boxes, from twenty mornings
    const boxes = mornings(tuesday, 20)

    // 2. Do one thing: lay each out the good way, on the day it came and a month later
    const [then, later] = [2, 32].map(day => boxes.map(box => goodWay(village, { ...tuesday, day }, box)))

    // 3. Check: the very same, down to the last square
    expect(later).toEqual(then)
  })

  it('take no time to pack that anybody would notice', () => {
    // 1. Set up: the busiest morning there is: a market day in the last month, with a large printer and everything on the pegboard
    const save = { ...tuesday, open: everywhere, fitted: fitted(...parts(60)), printers: [...printers(2), large] }
    const fridays = Array.from({ length: 60 }, (_, index) => ({ ...save, day: 2 + index })).filter(({ day }) => isFriday(day))
    morningBoxes(village, save)

    // 2. Do one thing: time each of them, and take the middle one, because the computer has other things to do as well
    const times = fridays.map((friday) => {
      const start = performance.now()
      morningBoxes(village, friday)
      return performance.now() - start
    }).toSorted((a, b) => a - b)

    // 3. Check: well under a tenth of a second
    expect(times[Math.floor(times.length / 2)]).toBeLessThan(100)
  })

  it('come from the friends of people at the stall, on a Monday', () => {
    // 1. Set up: two friends who heard about the radio knob and one about the clips, on a Sunday night and on a Monday night
    const save = { ...tuesday, friends: ['radio-knob', 'cable-clips', 'radio-knob'], fitted: fitted('radio-knob', 'gate-handle', 'shelf-pegs'), minute: 21 * 60 }

    // 2. Do one thing: go to bed each time
    const [monday, nextDay] = [7, 8].map(day => sleep(village, { ...save, day }))

    // 3. Check: both knobs are in Monday's box, and the clips, in another plastic, wait a week. Nobody comes on Tuesday
    expect(items(monday!.boxes[0]!).filter(item => item === 'radio-knob').length).toBeGreaterThanOrEqual(2)
    expect([monday!.boxes[0]!.plastic, monday!.friends]).toEqual(['ASA', ['cable-clips']])
    expect(nextDay!.friends).toHaveLength(3)
  })

  it('leave a friend for the Monday after when the book is full', () => {
    // 1. Set up: five boxes waiting, and a friend
    const save = { ...tuesday, day: 8, boxes: waiting(5), nextBox: 6, friends: ['cable-clips'] }

    // 2. Do one thing: wake up on Monday
    const after = morningBoxes(village, save)

    // 3. Check: nobody got in, and nobody is forgotten
    expect(after.friends).toEqual(['cable-clips'])
  })

  it('bring a friend something big all the same', () => {
    // 1. Set up: a friend who heard about the dodgem corner, a large printer to make it on, and other things in TPU
    const save = { ...tuesday, day: 8, friends: ['dodgem-corner'], fitted: fitted('dodgem-corner', 'printer-feet', 'washing-machine-foot', 'walking-stick-foot', 'parcel-scale-feet', 'suitcase-wheel'), printers: [...printers(1), large] }

    // 2. Do one thing: wake up on Monday
    const after = morningBoxes(village, save)

    // 3. Check: it is the first thing in the box, and the friend is seen to
    expect([items(after.boxes[0]!)[0], after.friends]).toEqual(['dodgem-corner', []])
  })

  it('each have their own number, even after others have gone', () => {
    // 1. Set up: a morning's box, posted, and then another morning
    const first = morningBoxes(village, tuesday)

    // 2. Do one thing: wake up again
    const second = morningBoxes(village, { ...first, day: 3, boxes: [] })

    // 3. Check: two different numbers
    expect([...first.boxes, ...second.boxes].map(({ id }) => id)).toEqual(['box-9', 'box-10'])
  })
})

describe('who a box is for', () => {
  it('is never somebody who has one in the book already', () => {
    // 1. Set up: a book with room for two more, on 60 mornings when two come
    const busy = { ...tuesday, fitted: fitted(...parts(28, ...SPECIAL), 'ticket-machine-gear') }
    const books = Array.from({ length: 60 }, (_, index) => ({ ...busy, day: 2 + index, nextBox: 9 + 2 * index, boxes: [4, 5, 23].map(note => boxOf(`box-${note}`, ['cable-clips'], { note })) }))

    // 2. Do one thing: wake up to each
    const senders = books.map(save => morningBoxes(village, save).boxes.map(noteFor))

    // 3. Check: five boxes from five different people every time, and all sorts of people in the end
    expect(senders.map(all => new Set(all).size)).toEqual(books.map(() => 5))
    expect(new Set(senders.flat()).size).toBeGreaterThan(20)
  })

  it('is everybody in turn, before anybody writes a second time', () => {
    // 1. Set up: five villages, and a box a morning that is posted the same day
    const start = Array.from({ length: 5 }, (_, seed) => ({ ...tuesday, seed: seed + 1 }))

    // 2. Do one thing: collect the first two rounds of senders in each
    const { senders } = village.rules.boxes
    const heard = start.map(save => Array.from({ length: 2 * senders }, (_, index) => morningBoxes(village, { ...save, day: 2 + index, nextBox: 9 + index }).boxes[0]!).map(noteFor))

    // 3. Check: no note within a round of itself, and the order is not the same in every village
    const gaps = heard.flatMap(notes => notes.flatMap((note, index) => notes.slice(index + 1).flatMap((other, between) => other === note ? [between + 1] : [])))
    expect(Math.min(...gaps)).toBe(senders)
    expect(new Set(heard.map(notes => notes.map(({ from }) => from).join())).size).toBe(5)
  })
})

describe('how far a box has got', () => {
  const box = boxOf('box-1', ['cable-clips', 'dragon-eggs', 'cable-clips'])
  const clips = { part: 'cable-clips', plastic: 'PETG' as const, for: 'box-1' }
  const onPlate = { item: 'cable-clips', for: 'box-1', x: 0, y: 0, block: [3, 1, 1] as [number, number, number] }

  it('goes by whatever in it is furthest behind', () => {
    // 1. Set up: one box with nothing done, half laid out, all laid out, all on a printer, taped up, and in your hands
    const plate = (...things: string[]) => ({ id: 'plate-1', kind: 'small' as const, plastic: 'PETG' as const, things: things.map(item => ({ ...onPlate, item })) })
    const rest = { ...box, pieces: box.pieces.map(piece => ({ ...piece, isDone: piece.item === 'dragon-eggs' })) }
    const full = { ...clips, left: 60, takes: 60, plate: [0, 1].map(x => ({ print: clips, x, y: 0, block: [3, 1, 1] as [number, number, number] })) }
    const saves = [
      saveWith({ boxes: [box] }),
      saveWith({ boxes: [box], plates: [plate('cable-clips')] }),
      saveWith({ boxes: [box], plates: [plate('cable-clips', 'cable-clips', 'dragon-eggs')] }),
      saveWith({ boxes: [rest], printers: [{ id: 'printer-1', kind: 'small', job: full }] }),
      saveWith({ boxes: [box], shelf: [clips] }),
      saveWith({ boxes: [box], carrying: [clips] }),
    ]

    // 2. Do one thing: ask about each
    const stages = saves.map(save => boxStage(save, save.boxes[0]!))

    // 3. Check: each its own answer, and the two clips are told apart
    expect(stages).toEqual(['to-lay', 'to-lay', 'waiting', 'printing', 'ready', 'with-you'])
    expect(stillToLay(saves[1]!, box)).toEqual(['dragon-eggs', 'cable-clips'])
  })

  it('is ready when the last thing in it comes off, as one parcel', () => {
    // 1. Set up: a box of three with nothing in it yet
    const save = saveWith({ boxes: [box] })
    const eggs = { ...clips, part: 'dragon-eggs' }

    // 2. Do one thing: put two things in it, and then the third
    const [two, all] = [[clips, eggs], [clips, eggs, clips]].map(prints => intoBoxes(save, prints))

    // 3. Check: nothing on the shelf until it is all there, and then one parcel worth all three
    expect([two!.shelf.length, two!.boxes[0]!.pieces.filter(({ isDone }) => isDone).length]).toEqual([0, 2])
    expect(all!.shelf).toEqual([clips])
    expect(boxPays(all!.boxes[0]!)).toBe(9 + 24 + 9)
  })

  it('counts towards knowing how to fill a plate when it was a neat one', () => {
    // 1. Set up: the same box, packed neatly and not
    const saves = [{ ...box, isNeat: true as const }, box].map(each => saveWith({ boxes: [each] }))

    // 2. Do one thing: finish each
    const after = saves.map(save => intoBoxes(save, [clips, clips, { ...clips, part: 'dragon-eggs' }]))

    // 3. Check: one more neat job for the first, and nothing for the second
    expect(after.map(({ skills }) => skills.plate)).toEqual([1, undefined])
  })
})
