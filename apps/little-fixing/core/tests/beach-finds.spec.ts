import type { Beach, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { finds, isFindMorning, lyingAt, lyingOn, nextFind, pickUpFromBeach } from '../src'
import { beachRules } from '../src/rules/beach'
import { DAYS_IN_A_MONTH, DAYS_IN_A_YEAR } from '../src/rules/calendar'
import { createDice } from '../src/rules/dice'
import { findWords } from '../src/story/beach'
import { LONGEST_LINE } from '../src/story/types'
import { saveWith } from './save-with'

const VILLAGES = Array.from({ length: 200 }, (_, index) => index + 1)
const on = (where: Beach) => finds.filter(find => find.on === where).length

/** Everything lying on one beach, into your bag. */
function pickedClean(save: Save, where: Beach): Save {
  return Array.from({ length: beachRules[where].spots }, (_, spot) => spot).reduce((now, spot) => pickUpFromBeach(now, where, spot), save)
}

interface Year { firsts: number[], found: { id: string, day: number }[] }

/** A year of going to one beach on this many days in seven, on days the dice choose. */
function aYear(seed: number, where: Beach, daysInSeven: number): Year {
  let save = saveWith({ seed })
  const year: Year = { firsts: [], found: [] }
  for (let day = beachRules.fromDay; day <= DAYS_IN_A_YEAR; day++) {
    if (createDice({ seed, day }, 'test-goes').next() >= daysInSeven / 7)
      continue
    const before = save.finds
    save = pickedClean({ ...save, day }, where)
    for (const [id, count] of Object.entries(save.finds)) {
      if (count > (before[id] ?? 0))
        year.found.push({ id, day })
    }
    if (Object.keys(save.finds).length > Object.keys(before).length)
      year.firsts.push(day)
  }
  return year
}

describe('the 24 finds', () => {
  it('are 24, six of them only on the sandbank, each with a name and one line that fits', () => {
    // 1. Set up: the list, and the words
    const all = finds.map(({ id }) => id)

    // 2. Do one thing: look up what each is called and says
    const words = all.map(id => findWords[id])

    // 3. Check: 24, 18 and 6 of them, none without words, none too long with its name in front, and no words for one that is not there
    expect([all.length, on('tideline'), on('sandbank')]).toEqual([24, 18, 6])
    expect(words.filter(one => !one || `${one.name}. ${one.line}`.length > LONGEST_LINE)).toEqual([])
    expect(Object.keys(findWords).sort()).toEqual([...all].sort())
  })

  it('all turn up by the end of the year for somebody who goes five days in seven, and for somebody who goes four', () => {
    // 1. Set up: two hundred villages
    const years = VILLAGES.map(seed => [5, 4].map(days => aYear(seed, 'tideline', days)))

    // 2. Do one thing: count how many different ones each has by the last day
    const [often, less] = [0, 1].map(which => years.map(year => year[which]!.firsts.length))

    // 3. Check: all 18, in every one of the two hundred for five days, and in nineteen out of twenty for four
    expect(Math.min(...often!)).toBe(18)
    expect(less!.filter(count => count === 18).length).toBeGreaterThanOrEqual(190)
  })

  it('are on four mornings in every month on the tideline, and three on the sandbank', () => {
    // 1. Set up: every month of a year, in two hundred villages
    const months = VILLAGES.flatMap(seed => Array.from({ length: DAYS_IN_A_YEAR / DAYS_IN_A_MONTH }, (_, month) => ({ seed, first: month * DAYS_IN_A_MONTH + 1 })))

    // 2. Do one thing: count the mornings with a find lying there, on each beach
    const mornings = (where: Beach) => months.map(({ seed, first }) => Array.from({ length: DAYS_IN_A_MONTH }, (_, index) => saveWith({ seed, day: first + index })).filter(save => lyingOn(save, where).some(washed => 'find' in washed)).length)

    // 3. Check: never one more and never one fewer
    expect([...new Set(mornings('tideline'))]).toEqual([4])
    expect([...new Set(mornings('sandbank'))]).toEqual([3])
  })

  it('never come round twice in a week, on either beach, even for somebody who goes every day', () => {
    // 1. Set up: two hundred villages, every day of the year, both beaches
    const years = VILLAGES.flatMap(seed => (['tideline', 'sandbank'] as const).map(where => aYear(seed, where, 7).found))

    // 2. Do one thing: measure the days between one of a thing and the next
    const gaps = years.flatMap(found => found.flatMap(({ id, day }, index) => {
      const next = found.slice(index + 1).find(other => other.id === id)
      return next ? [next.day - day] : []
    }))

    // 3. Check: there are some that come round, and always more than seven days on
    expect(gaps.length).toBeGreaterThan(100)
    expect(Math.min(...gaps)).toBeGreaterThan(7)
  })

  it('are always one you have not got, for as long as there is one', () => {
    // 1. Set up: a village with every find on the tideline but the goose, and two of the bell
    const got = Object.fromEntries(finds.filter(({ on: where, id }) => where === 'tideline' && id !== 'plastic-goose').map(({ id }) => [id, 1]))
    const save = saveWith({ finds: { ...got, 'quiet-bell': 2 } })

    // 2. Do one thing: ask what the tide brings next, now and once you have the goose
    const next = nextFind(save, 'tideline').id
    const after = nextFind({ ...save, finds: { ...save.finds, 'plastic-goose': 1 } }, 'tideline').id

    // 3. Check: the goose, and then anything but the one there are two of
    expect(next).toBe('plastic-goose')
    expect(after).not.toBe('quiet-bell')
  })

  it('are counted once each, and are not bits', () => {
    // 1. Set up: the first morning with a find on it, and where it is
    const day = Array.from({ length: 7 }, (_, index) => index + 8).find(one => isFindMorning(saveWith({ day: one }), 'tideline'))!
    const save = saveWith({ day })
    const spot = Array.from({ length: 14 }, (_, index) => index).find(index => 'find' in (lyingAt(save, 'tideline', index) ?? {}))!

    // 2. Do one thing: pick it up, and press again
    const after = pickUpFromBeach(pickUpFromBeach(save, 'tideline', spot), 'tideline', spot)

    // 3. Check: one of it, and nothing in the bag for the belt
    expect(Object.values(after.finds)).toEqual([1])
    expect(after.beach.bits).toBe(0)
  })
})
