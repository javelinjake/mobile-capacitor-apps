import type { Talker } from '../src/rules/stall'
import type { Answer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { answer, closeStall, fifthOff, hasStory, stallDay, stallIsOn } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

/** The first Saturday, at five, with the awning up and twenty things in the box. */
const saturday = saveWith({
  day: 6,
  minute: 17 * 60,
  fitted: fitted('stall-pegs', 'music-box-key', 'radio-knob'),
  stock: { 'music-box-key': 8, 'radio-knob': 6, 'dragon-eggs': 6 },
})
const key = (limit: number): Talker => ({ index: 0, item: 'music-box-key', price: 22, limit, roll: 0 })
const all: Answer[] = ['ticket', 'fifth-off', 'whose']
const inTheBox = (save: Save) => Object.values(save.stock).reduce((sum, count) => sum + count, 0)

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

  it('sells fourteen things at most, and three or four people stop to talk', () => {
    // 1. Set up: twenty things in the box, on a hundred Saturdays, and then only two things
    const evenings = Array.from({ length: 100 }, (_, week) => stallDay(village, { ...saturday, day: 6 + week * 7 }))
    const quiet = stallDay(village, { ...saturday, stock: { 'dragon-eggs': 2 } })

    // 2. Do one thing: count them
    const talking = new Set(evenings.map(({ talkers }) => talkers.length))
    const sold = new Set(evenings.map(({ talkers, quietly }) => talkers.length + quietly.length))

    // 3. Check: always fourteen, both three and four talkers happen, and nobody buys what is not there
    expect([...sold]).toEqual([14])
    expect([...talking].sort()).toEqual([3, 4])
    expect([quiet.talkers.length, quiet.quietly.length]).toEqual([2, 0])
  })

  it('brings people who will pay from 70% to 130% of the price', () => {
    // 1. Set up: everybody who talks on two hundred Saturdays
    const talkers = Array.from({ length: 200 }, (_, week) => stallDay(village, { ...saturday, day: 6 + week * 7 }).talkers).flat()

    // 2. Do one thing: see how their limits compare with the ticket
    const shares = talkers.map(({ limit, price }) => limit / price)

    // 3. Check: never past either end, and close to both
    expect([Math.min(...shares), Math.max(...shares)].map(share => Math.round(share * 100) / 100)).toEqual([0.7, 1.3])
    expect(shares.some(share => share < 1) && shares.some(share => share > 1)).toBe(true)
  })

  it('is the same evening however often you open the app', () => {
    // 1. Set up: one Saturday
    const save = saturday

    // 2. Do one thing: draw it twice, and once in another village
    const [first, again, other] = [save, { ...save }, { ...save, seed: 2 }].map(each => stallDay(village, each))

    // 3. Check: the same people with the same limits, and different ones next door
    expect(again).toEqual(first)
    expect(other).not.toEqual(first)
  })
})

describe('your answer to a customer', () => {
  it('keeps to the ticket, and they pay it if it is within their limit', () => {
    // 1. Set up: a £22 key, and people who will go to £21.90, £22 and £28
    const limits = [21.9, 22, 28]

    // 2. Do one thing: keep to £22
    const sales = limits.map(limit => answer(village, key(limit), 'ticket'))

    // 3. Check: the first puts it back, and the others pay £22 and no more
    expect(sales).toEqual([{ bought: false, paid: 0 }, { bought: true, paid: 22 }, { bought: true, paid: 22 }])
  })

  it('knocks a fifth off, to a whole pound, for anybody whose limit reaches that far', () => {
    // 1. Set up: people who will go to £17, £18 and £28
    const limits = [17, 18, 28]

    // 2. Do one thing: call it £18
    const sales = limits.map(limit => answer(village, key(limit), 'fifth-off'))

    // 3. Check: the last one would have paid the ticket, and still only pays £18
    expect(fifthOff(22)).toBe(18)
    expect(sales.map(({ paid }) => paid)).toEqual([0, 18, 18])
  })

  it('tells them whose it was, and they always pay the ticket', () => {
    // 1. Set up: somebody who would never have paid £22
    const customer = key(15.4)

    // 2. Do one thing: tell them about Mrs Lall
    const sale = answer(village, customer, 'whose')

    // 3. Check: £22
    expect(sale).toEqual({ bought: true, paid: 22 })
  })

  it('has nobody to tell them about when it is a dragon egg', () => {
    // 1. Set up: somebody with plenty of money and a dragon egg
    const egg: Talker = { ...key(99), item: 'dragon-eggs', price: 24 }

    // 2. Do one thing: try to say whose it was
    const sale = answer(village, egg, 'whose')

    // 3. Check: it was nobody's, so they put it back
    expect([hasStory(village, 'dragon-eggs'), hasStory(village, 'music-box-key')]).toEqual([false, true])
    expect(sale).toEqual({ bought: false, paid: 0 })
  })
})

describe('closing the stall', () => {
  it('banks every sale, and takes what sold out of the box', () => {
    // 1. Set up: a whole evening, keeping to the ticket with everybody
    const evening = stallDay(village, saturday)
    const answers = evening.talkers.map((): Answer => 'ticket')

    // 2. Do one thing: close up
    const after = closeStall(village, saturday, evening, answers)

    // 3. Check: the money is what each of them paid, the box is lighter by as many, and there is one line at bedtime
    const price = (item: string) => ({ 'music-box-key': 22, 'radio-knob': 11, 'dragon-eggs': 24 })[item]!
    const talked = evening.talkers.filter(({ limit, price: ticket }) => limit >= ticket)
    const money = [...talked.map(({ item }) => item), ...evening.quietly].reduce((sum, item) => sum + price(item), 0)
    const count = talked.length + evening.quietly.length
    expect(after.cash).toBe(22 + money)
    expect(inTheBox(after)).toBe(20 - count)
    expect(after.today).toEqual([{ what: 'stall', count, money }])
  })

  it('sends a friend on Monday for everything you told a story about', () => {
    // 1. Set up: four people with money to spare, looking at two keys and two knobs
    const talkers = ['music-box-key', 'music-box-key', 'radio-knob', 'radio-knob'].map((item, index) => ({ ...key(99), item, index }))

    // 2. Do one thing: tell the first and the last whose it was, and the others the price
    const after = closeStall(village, saturday, { talkers, quietly: [] }, ['whose', 'ticket', 'fifth-off', 'whose'])

    // 3. Check: all four bought, and two friends want what those two were told about
    expect(after.today[0]!.count).toBe(4)
    expect(after.friends).toEqual(['music-box-key', 'radio-knob'])
  })

  it('keeps to the ticket with anybody you gave no answer to', () => {
    // 1. Set up: somebody who would pay £20 for a £22 key, and somebody who would pay £30
    const evening = { talkers: [key(20), { ...key(30), index: 1 }], quietly: [] }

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
    expect([stallIsOn(closed), stallIsOn({ ...closed, day: 13 })]).toEqual([false, true])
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
  })
})
