import type { FrontId } from '../src/rules/at-the-front'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { heardAbout, whyNotThat } from '../src/play/at-the-front'
import { eveningWith, frontPays, heardTonight, suits } from '../src/rules/at-the-front'
import { copySells, readCopy } from '../src/rules/finishes'
import { stallDay, toPutOut } from '../src/rules/haggling'
import { salePlastic } from '../src/rules/items'
import { closeStall } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { frontWords } from '../src/story/at-the-front'
import { everywhere, fitted, saveWith } from './save-with'

/** A bit of everything: one in silk, a drawing of yours, somebody’s old part, something soft, and the cheap and the dear. */
const [drawing] = village.designs
const soft = village.parts.find(({ id }) => salePlastic(village, saveWith({}), id) === 'TPU')!
const MIXED = { 'music-box-key': 3, 'music-box-key in silk': 1, 'dragon-eggs': 3, [drawing!.id]: 2, [soft.id]: 2 }
const saturday = (week: number, changes: Partial<Save> = {}): Save => saveWith({ day: 6 + week * 7, minute: 17 * 60, open: everywhere, fitted: fitted('stall-pegs', 'music-box-key', soft.id), stock: MIXED, ...changes })
const weeks = Array.from({ length: 24 }, (_, week) => week)
const priceOf = (key: string) => copySells(village, readCopy(key))

describe('what is heard at the stall about tonight', () => {
  it('begins in the third week, so the first two Saturdays are as they always were', () => {
    // 1. Set up: the first three Saturdays, with plenty to choose from
    const first = [0, 1, 2].map(week => saturday(week))

    // 2. Do one thing: ask whoever minds the stall
    const heard = first.map(save => heardAbout(village, save))

    // 3. Check: nothing, nothing, and then something
    expect(heard).toEqual([null, null, expect.any(String)])
  })

  it('is never the same thing two weeks running, and all six come round', () => {
    // 1. Set up: twenty-two Saturdays with the same box
    const saves = weeks.slice(2).map(week => saturday(week))

    // 2. Do one thing: see what is heard on each
    const heard = saves.map(save => heardTonight(village, save))

    // 3. Check: six different things, and never one that was there the week before
    expect(new Set(heard).size).toBe(6)
    expect(heard).not.toContain(null)
    expect(heard.filter((id, index) => index > 0 && id === heard[index - 1])).toEqual([])
  })

  it('always leaves something right and something wrong to put there, and says nothing when it could not', () => {
    // 1. Set up: a full box, a box with only two sorts of thing in it, and a box with one
    const boxes: Save['stock'][] = [MIXED, { 'dragon-eggs': 2, 'music-box-key': 1 }, { 'dragon-eggs': 6 }]
    const evenings = boxes.map(stock => weeks.slice(2).map(week => saturday(week, { stock })))

    // 2. Do one thing: try everything there is against what is heard
    const choices = evenings.map(saves => saves.flatMap((save) => {
      const front = heardTonight(village, save)
      return front ? [toPutOut(save).filter(key => suits(village, save, front, key)).length / toPutOut(save).length] : []
    }))

    // 3. Check: some but not all of it is right, every time, and nobody asks about the only thing you have
    expect(choices[0]).toHaveLength(22)
    expect([...choices[0]!, ...choices[1]!].every(share => share > 0 && share < 1)).toBe(true)
    expect(choices[2]).toEqual([])
  })

  it('means what it says about each of the six', () => {
    // 1. Set up: the full box
    const save = saturday(2)
    const all: FrontId[] = ['wedding', 'birthdays', 'no-change', 'raffle', 'old-times', 'new-baby']

    // 2. Do one thing: see what suits each
    const right = Object.fromEntries(all.map(front => [front, toPutOut(save).filter(key => suits(village, save, front, key))]))

    // 3. Check: the one in silk, your drawing, the cheapest, the dearest, what was once somebody’s, and the soft one
    const prices = toPutOut(save).map(priceOf)
    expect(right).toMatchObject({ 'wedding': ['music-box-key in silk'], 'birthdays': [drawing!.id], 'new-baby': [soft.id] })
    expect(right['no-change']!.map(priceOf)).toEqual([Math.min(...prices)])
    expect(right.raffle!.map(priceOf)).toEqual([Math.max(...prices)])
    expect(right['old-times']).toEqual(['music-box-key', 'music-box-key in silk', soft.id].sort())
  })
})

describe('what you put at the front', () => {
  const save = saturday(2)
  const front = heardTonight(village, save)!
  const right = toPutOut(save).find(key => suits(village, save, front, key))!
  const wrong = toPutOut(save).find(key => !suits(village, save, front, key))!
  const inTheBox = ({ stock }: Save) => Object.values(stock).reduce((sum, count) => sum + count, 0)

  it('goes before anything else for a third over its ticket, when it is right', () => {
    // 1. Set up: the evening with the right thing there
    const evening = eveningWith(village, save, right)

    // 2. Do one thing: let nobody else buy anything
    const after = closeStall(village, save, { talkers: [], quietly: [], front: evening.front }, [])

    // 3. Check: one of it has gone, for a third over, to the pound
    expect(evening.front).toEqual({ key: right, paid: frontPays(village, right) })
    expect(after.cash - save.cash).toBe(Math.round(priceOf(right) * 1.33))
    expect(after.stock[right] ?? 0).toBe(save.stock[right]! - 1)
  })

  it('takes a place on the table and not an extra one, and never sells what is not in the box', () => {
    // 1. Set up: every Saturday for half a year with the right thing there, answered as the ticket says
    const saves = weeks.slice(2).map(week => saturday(week))
    const evenings = saves.map(one => ({ one, evening: eveningWith(village, one, toPutOut(one).find(key => suits(village, one, heardTonight(village, one)!, key))!) }))

    // 2. Do one thing: count what is on the table each time, and close up
    const counts = evenings.map(({ evening: { talkers, quietly } }) => 1 + quietly.length + talkers.reduce((sum, { others }) => sum + 1 + others.length, 0))
    const closed = evenings.map(({ one, evening }) => closeStall(village, one, evening, []))

    // 3. Check: as many as on any other night, and every evening could be closed
    expect(counts).toEqual(saves.map(one => Math.min(inTheBox(one), village.rules.stall.sells)))
    expect(closed.filter((after, index) => after === saves[index])).toEqual([])
  })

  it('costs nothing when it is wrong, or is not in the box, or you do not say: the evening is just the same', () => {
    // 1. Set up: the evening as it is with nothing said
    const plain = stallDay(village, save)

    // 2. Do one thing: put the wrong thing there, and something you have not got
    const evenings = [wrong, 'radio-knob'].map(key => eveningWith(village, save, key))

    // 3. Check: the same people, after the same things
    expect(evenings).toEqual([plain, plain])
  })

  it('says why it was not that one, with something from your box that would have done, and nothing when it was right', () => {
    // 1. Set up: every Saturday for half a year, with every wrong thing there and every right one
    const tries = weeks.slice(2).flatMap((week) => {
      const one = saturday(week)
      const heard = heardTonight(village, one)!
      return toPutOut(one).map(key => ({ one, heard, isRight: suits(village, one, heard, key), evening: eveningWith(village, one, key) }))
    })

    // 2. Do one thing: ask why not, each time
    const told = tries.map(({ one, evening }) => whyNotThat(village, one, evening))

    // 3. Check: nothing for a right one, and otherwise the reason that goes with what was heard, and a thing that suits
    expect(tries.map(({ isRight }, index) => isRight === (told[index] === null))).not.toContain(false)
    for (const [index, { one, heard, isRight }] of tries.entries()) {
      if (!isRight)
        expect([told[index]!.why, toPutOut(one).includes(told[index]!.instead), suits(village, one, heard, told[index]!.instead)]).toEqual([frontWords[heard].wrong, true, true])
    }
  })

  it('has nothing to explain on a night when nothing was heard', () => {
    // 1. Set up: the first two Saturdays, with a full box
    const first = [0, 1].map(week => saturday(week))

    // 2. Do one thing: ask why not
    const told = first.map(one => whyNotThat(village, one, stallDay(village, one)))

    // 3. Check: not a word
    expect(told).toEqual([null, null])
  })
})
