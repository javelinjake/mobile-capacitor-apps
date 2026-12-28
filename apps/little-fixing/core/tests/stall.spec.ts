import type { CustomerKind, Talker } from '../src/rules/haggling'
import type { Answer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { whereIs } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { press } from '../src/play/press'
import { wake } from '../src/play/waking'
import { sleep } from '../src/rules/day'
import { answer, ANSWERS, BEST_ANSWER, CUSTOMER_KINDS, fifthOff, hasStory, keepBack, onTheTableTonight, stallDay } from '../src/rules/haggling'
import { closeStall, openPitch, pitchToday, stallIsOn } from '../src/rules/stall'
import { village } from '../src/rules/village'
import * as told from '../src/story/told'
import { everywhere, fitted, saveWith } from './save-with'

/** The first Saturday, at five, with the awning up and twenty things in the box. */
const saturday = saveWith({
  day: 6,
  minute: 17 * 60,
  fitted: fitted('stall-pegs', 'music-box-key', 'radio-knob'),
  stock: { 'music-box-key': 8, 'radio-knob': 6, 'dragon-eggs': 6 },
})
/** Somebody holding a £22 key. A bargain hunter has their eye on a second, and there are two people behind anybody who is not sure. */
const withAKey = (kind: CustomerKind): Talker => ({ index: 0, kind, item: 'music-box-key', price: 22, others: kind === 'bargain' ? ['music-box-key'] : kind === 'unsure' ? ['radio-knob', 'dragon-eggs'] : [] })
const all: Answer[] = ['ticket', 'fifth-off', 'whose']
const inTheBox = (save: Save) => Object.values(save.stock).reduce((sum, count) => sum + count, 0)
const everySaturday = (count: number, save: Save = saturday) => Array.from({ length: count }, (_, week) => stallDay(village, { ...save, day: 6 + week * 7 }))

describe('the Saturday stall', () => {
  it('is open from five until ten on a Saturday, once it has its pegs', () => {
    // 1. Set up: a minute either side of each, a Friday, and a Saturday with no pegs
    const saves = [
      { ...saturday, minute: 17 * 60 - 1 },
      saturday,
      { ...saturday, minute: 22 * 60 - 1 },
      { ...saturday, minute: 22 * 60 },
      { ...saturday, day: 5 },
      { ...saturday, fitted: {} },
    ]

    // 2. Do one thing: see whether it is on
    const answers = saves.map(stallIsOn)

    // 3. Check: only on Saturday evening, only with the pegs in
    expect(answers).toEqual([false, true, true, false, false, false])
  })

  it('is on Pat’s step from the second Saturday, for anybody who has no pegs yet, and Pat minds it', () => {
    // 1. Set up: one o’clock on the first two Saturdays with no pegs, and on the second with them. There is something on that evening, so it is out early
    const saves = [6, 13].map(day => ({ ...saturday, day, minute: 13 * 60, fitted: {} }))
    const withPegs = { ...saturday, day: 13, minute: 13 * 60 }

    // 2. Do one thing: ask where the stall is, and where Pat is
    const places = [...saves, withPegs].map(save => [openPitch(save)?.area ?? null, whereIs(village, save, 'Pat')!.room])

    // 3. Check: nowhere on the first, the high street on the second, and the pier for whoever has got that far
    expect(places).toEqual([[null, 'post-office'], ['street', 'street'], ['pier', 'post-office']])
  })

  it('has a table outside the post office on those Saturdays only, that opens the same page', () => {
    // 1. Set up: a Friday, a Saturday at nine and the same one at one, with no pegs
    const table = rooms.street.things.find(({ id }) => id === 'step-stall')!
    const [friday, morning, later] = [[12, 9], [13, 9], [13, 13]].map(([day, hour]) => ({ ...saturday, day: day!, minute: hour! * 60, fitted: {} }))

    // 2. Do one thing: see when it is out, and press A at it
    const isOut = [friday!, morning!, later!].map(save => table.when!(save))
    const pages = [morning!, later!].map(save => press(village, save, { thing: table }, 0).then ?? null)

    // 3. Check: not on a Friday, only to look at in the morning, and open at one
    expect(isOut).toEqual([false, true, true])
    expect(pages).toEqual([null, { kind: 'stall' }])
  })

  it('has no table on the step once you have packed up, or it has gone ten, and Pat has gone in', () => {
    // 1. Set up: seven o’clock on an ordinary Saturday with no pegs, the same with the stall done, and ten o’clock
    const table = rooms.street.things.find(({ id }) => id === 'step-stall')!
    const evening = { ...saturday, day: 20, minute: 19 * 60, fitted: {} }
    const saves = [evening, { ...evening, lastStall: 20 }, { ...evening, minute: 22 * 60 }]

    // 2. Do one thing: look for the table, and for Pat
    const seen = saves.map(save => [table.when!(save), whereIs(village, save, 'Pat')?.room === 'street'])

    // 3. Check: both there, and then neither, so there is nothing to press where you cannot see anything
    expect(seen).toEqual([[true, true], [false, false], [false, false]])
  })

  it('has Pat behind the table on the step on a Saturday with something else on, and says when in the morning', () => {
    // 1. Set up: no pegs yet, on the Friday before the Long Table and the one before the Lantern Walk, with the railcar and the note about the step both still news
    const fridays = [12, 40].map(day => ({ ...saturday, day, minute: 22 * 60, open: everywhere, hasTicket: true, fitted: {}, seen: ['first-morning', 'first-order'] }))

    // 2. Do one thing: go to bed, and be at the table half an hour after it opens
    const says = fridays.map(friday => wake(village, friday, sleep(village, friday), 'slept').says.map(({ words }) => words))
    const pat = fridays.map(friday => whereIs(village, { ...friday, day: friday.day + 1, minute: 11 * 60 + 30 }, 'Pat'))

    // 3. Check: three boxes at most, the last of them the hours, and Pat is on the step though there is a big day to get ready for
    expect(says.map(boxes => [boxes.length <= 3, boxes.at(-1)])).toEqual([1, 2].map(() => [true, told.stepEarlyForIt(11 * 60, 16 * 60)[0]!.words]))
    expect(pat).toEqual([1, 2].map(() => ({ room: 'street', ...rooms.street.spots['stall-pat']! })))
  })

  it('sells fourteen things at most, and three to five people stop to talk', () => {
    // 1. Set up: twenty things in the box, on a hundred Saturdays, and then only two things
    const evenings = everySaturday(100)
    const quiet = stallDay(village, { ...saturday, stock: { 'dragon-eggs': 2 } })

    // 2. Do one thing: count them, with whatever else each person might go home with
    const talking = new Set(evenings.map(({ talkers }) => talkers.length))
    const out = new Set(evenings.map(({ talkers, quietly }) => talkers.length + talkers.flatMap(({ others }) => others).length + quietly.length))

    // 3. Check: always fourteen, three, four and five talkers all happen, and nobody is after what is not there
    expect([...out]).toEqual([14])
    expect([...talking].sort()).toEqual([3, 4, 5])
    expect(quiet.talkers.length + quiet.talkers.flatMap(({ others }) => others).length + quiet.quietly.length).toBe(2)
  })

  it('brings one more person once there is bunting on it', () => {
    // 1. Set up: a hundred Saturdays, and the same with the bunting that ten presents bring
    const plain = everySaturday(100)

    // 2. Do one thing: count who stops each time
    const decked = everySaturday(100, { ...saturday, rewards: ['bunting'] })

    // 3. Check: one more, every time
    expect(decked.map(({ talkers }) => talkers.length)).toEqual(plain.map(({ talkers }) => talkers.length + 1))
  })

  it('brings all four kinds, never two of the same in a row', () => {
    // 1. Set up: a hundred Saturdays, with something in silk on the table for a collector
    const evenings = everySaturday(100, { ...saturday, stock: { ...saturday.stock, 'dragon-eggs in silk': 5 } })

    // 2. Do one thing: see who comes after whom
    const kinds = evenings.map(({ talkers }) => talkers.map(({ kind }) => kind))

    // 3. Check: every kind there is, and always somebody different next
    expect(new Set(kinds.flat())).toEqual(new Set(CUSTOMER_KINDS))
    expect(kinds.filter(evening => evening.some((kind, index) => kind === evening[index + 1]))).toEqual([])
  })

  it('has whoever would stop for what is on it: nobody asks whose a dragon egg was, and a collector wants something special', () => {
    // 1. Set up: a table of dragon eggs, a table of radio knobs, and one of eggs in silk
    const tables: Save['stock'][] = [{ 'dragon-eggs': 20 }, { 'radio-knob': 20 }, { 'dragon-eggs in silk': 20 }]

    // 2. Do one thing: see who stops at each on a hundred Saturdays
    const kinds = tables.map(stock => new Set(everySaturday(100, { ...saturday, stock }).flatMap(({ talkers }) => talkers.map(({ kind }) => kind))))

    // 3. Check: neighbours only for what was somebody’s, and collectors only for the silk
    expect(kinds.map(who => [...who].sort())).toEqual([['bargain', 'unsure'], ['bargain', 'neighbour', 'unsure'], ['bargain', 'collector', 'unsure']])
  })

  it('is the same evening however often you open the app', () => {
    // 1. Set up: one Saturday
    const save = saturday

    // 2. Do one thing: draw it twice, and once in another village
    const [first, again, other] = [save, { ...save }, { ...save, seed: 2 }].map(each => stallDay(village, each))

    // 3. Check: the same people after the same things, and different ones next door
    expect(again).toEqual(first)
    expect(other).not.toEqual(first)
  })
})

describe('what goes on the table', () => {
  it('is one of everything before two of anything', () => {
    // 1. Set up: thirty dragon eggs, and one each of two other things
    const save = { ...saturday, stock: { 'dragon-eggs': 30, 'music-box-key': 1, 'radio-knob in silk': 1 } }

    // 2. Do one thing: lay it out
    const table = onTheTableTonight(save)

    // 3. Check: both of the others are out, and eggs fill what is left
    expect(table).toHaveLength(14)
    expect(new Set(table.slice(0, 3))).toEqual(new Set(['dragon-eggs', 'music-box-key', 'radio-knob in silk']))
  })

  it('leaves out what you are keeping, until you put it out again', () => {
    // 1. Set up: the full box, with the keys to keep
    const keeping = keepBack(saturday, 'music-box-key')

    // 2. Do one thing: lay it out both ways, and pack up a whole evening
    const tables = [keeping, keepBack(keeping, 'music-box-key')].map(save => onTheTableTonight(save).includes('music-box-key'))
    const after = closeStall(village, keeping, stallDay(village, keeping), all)

    // 3. Check: not there, there again, and all eight keys are still in the box after selling the rest
    expect(tables).toEqual([false, true])
    expect(after.stock['music-box-key']).toBe(8)
    expect(after.cash).toBeGreaterThan(saturday.cash)
  })
})

describe('your answer to a customer', () => {
  it('is best one way for each kind, and no two kinds want the same thing said', () => {
    // 1. Set up: all four of them with the same key, and what each of the four answers comes to, with a friend’s box counted as £1
    const comesTo = (kind: CustomerKind, says: Answer) => {
      const { paid, others } = answer(village, withAKey(kind), says)
      return paid + others.reduce((sum, other) => sum + other.paid, 0) + (kind === 'neighbour' && says === 'whose' ? 1 : 0)
    }

    // 2. Do one thing: find the answers nothing else beats
    const best = CUSTOMER_KINDS.map((kind) => {
      const money = ANSWERS.map(says => comesTo(kind, says))
      return ANSWERS.filter((_, index) => money[index] === Math.max(...money))
    })

    // 3. Check: one each, the one the rules say, and all four different
    expect(best).toEqual(CUSTOMER_KINDS.map(kind => [BEST_ANSWER[kind]]))
    expect(new Set(best.flat()).size).toBe(4)
  })

  it('gets the ticket out of a neighbour whatever you say, and a bargain hunter or a collector puts it back', () => {
    // 1. Set up: every answer that is not the best one for each kind
    const wrong = CUSTOMER_KINDS.map(kind => ANSWERS.filter(says => says !== BEST_ANSWER[kind]))

    // 2. Do one thing: say them all
    const paid = CUSTOMER_KINDS.map((kind, index) => new Set(wrong[index]!.map(says => answer(village, withAKey(kind), says).paid)))

    // 3. Check: £22 from a neighbour and from somebody not sure, and nothing from the other two
    expect(paid.map(all => [...all])).toEqual([[22], [0], [0], [22]])
  })

  it('knocks a fifth off, to a whole pound, for both of the two they go home with', () => {
    // 1. Set up: a bargain hunter with a £22 key, and a second one on the table
    const customer = withAKey('bargain')

    // 2. Do one thing: call it £18
    const sale = answer(village, customer, 'fifth-off')

    // 3. Check: £18 twice, which is more than the ticket
    expect(fifthOff(22)).toBe(18)
    expect(sale).toEqual({ bought: true, paid: 18, others: [{ key: 'music-box-key', paid: 18 }] })
  })

  it('shows them, and two more people who stopped to watch buy something each', () => {
    // 1. Set up: somebody holding it upside down
    const customer = withAKey('unsure')

    // 2. Do one thing: show them
    const sale = answer(village, customer, 'show')

    // 3. Check: the ticket for all three
    expect(sale).toEqual({ bought: true, paid: 22, others: [{ key: 'radio-knob', paid: 11 }, { key: 'dragon-eggs', paid: 24 }] })
  })

  it('has nobody to tell them about when it is a dragon egg', () => {
    // 1. Set up: a dragon egg, and a music box key
    const things = ['dragon-eggs', 'music-box-key']

    // 2. Do one thing: ask whether each was ever anybody’s
    const answers = things.map(item => hasStory(village, item))

    // 3. Check: only the key
    expect(answers).toEqual([false, true])
  })
})

describe('closing the stall', () => {
  it('banks every sale, and takes what sold out of the box', () => {
    // 1. Set up: a whole evening, saying the right thing to everybody
    const evening = stallDay(village, saturday)
    const answers = evening.talkers.map(({ kind }) => BEST_ANSWER[kind])

    // 2. Do one thing: close up
    const after = closeStall(village, saturday, evening, answers)

    // 3. Check: all fourteen gone, a fifth off two for every bargain hunter, and there is one line at bedtime
    const price = (item: string) => ({ 'music-box-key': 22, 'radio-knob': 11, 'dragon-eggs': 24 })[item]!
    const full = [...evening.talkers.flatMap(({ item, others }) => [item, ...others]), ...evening.quietly].reduce((sum, item) => sum + price(item), 0)
    const off = evening.talkers.filter(({ kind }) => kind === 'bargain').flatMap(({ item, others }) => [item, ...others]).reduce((sum, item) => sum + price(item) - fifthOff(price(item)), 0)
    expect(after.cash).toBe(22 + full - off)
    expect(inTheBox(after)).toBe(20 - 14)
    expect(after.today).toEqual([{ what: 'stall', count: 14, money: full - off }])
  })

  it('sends a friend on Monday for every neighbour you told whose it was', () => {
    // 1. Set up: three neighbours and a bargain hunter, looking at two keys and two knobs
    const talkers = ['music-box-key', 'music-box-key', 'radio-knob', 'radio-knob'].map((item, index): Talker => ({ ...withAKey(index === 2 ? 'bargain' : 'neighbour'), item, index, others: [] }))

    // 2. Do one thing: tell all but the second whose it was
    const after = closeStall(village, saturday, { talkers, quietly: [] }, ['whose', 'ticket', 'whose', 'whose'])

    // 3. Check: the bargain hunter put it back, and two friends want what the other two were told about
    expect(after.today[0]!.count).toBe(3)
    expect(after.friends).toEqual(['music-box-key', 'radio-knob'])
  })

  it('keeps to the ticket with anybody you gave no answer to', () => {
    // 1. Set up: a bargain hunter and a collector, both with a £22 key
    const evening = { talkers: [withAKey('bargain'), { ...withAKey('collector'), index: 1 }], quietly: [] }

    // 2. Do one thing: close up without a word to either
    const after = closeStall(village, saturday, evening, [])

    // 3. Check: one key sold, for £22
    expect(after.today).toEqual([{ what: 'stall', count: 1, money: 22 }])
  })

  it('happens once a Saturday', () => {
    // 1. Set up: an evening already sold and closed
    const evening = stallDay(village, saturday)
    const closed = closeStall(village, saturday, evening, all)

    // 2. Do one thing: try to open again, and to close it again
    const again = closeStall(village, closed, evening, all)

    // 3. Check: it is shut until next week, and nothing is paid twice
    expect([stallIsOn(closed), stallIsOn({ ...closed, day: 20 })]).toEqual([false, true])
    expect(again).toBe(closed)
  })

  it('sells nothing that is not in the box', () => {
    // 1. Set up: an evening drawn from a full box, and a box that has been emptied since
    const evening = stallDay(village, saturday)
    const empty = { ...saturday, stock: {} }

    // 2. Do one thing: close up with that evening, and with an evening of nothing at all
    const after = [closeStall(village, empty, evening, all), closeStall(village, empty, stallDay(village, empty), [])]

    // 3. Check: the very same save, both times, so an empty box does not use up your Saturday
    expect(after.every(save => save === empty)).toBe(true)
  })

  it('still counts when the talking runs on past ten', () => {
    // 1. Set up: an evening that was opened at five to ten and closed at five past
    const evening = stallDay(village, saturday)

    // 2. Do one thing: close up late
    const after = closeStall(village, { ...saturday, minute: 22 * 60 + 5 }, evening, all)

    // 3. Check: paid all the same
    expect(after.cash).toBeGreaterThan(100)
    expect(pitchToday(after)!.area).toBe('pier')
  })
})
