import { describe, expect, it } from 'vitest'
import { bestGo, goesLeft, isPossible, lastDayOf, newSave, placeRows, thisWeek, tidyName, trialBegun, trialDone, trialFor, trialScore, trialsWon, trialWeekOf, winnersOf } from '../src'

const WEEK = '2026-12-21'

describe('a weekly trial', () => {
  it('runs from Monday to Sunday', () => {
    expect(trialWeekOf('2026-12-24')).toBe(WEEK)
    expect(trialWeekOf(WEEK)).toBe(WEEK)
    expect(trialWeekOf('2026-12-27')).toBe(WEEK)
    expect(trialWeekOf('2026-12-28')).toBe('2026-12-28')
    expect(lastDayOf(WEEK)).toBe('2026-12-27')
  })

  it('adds ten seconds for each sheep left out', () => {
    expect(trialScore({ seconds: 58, lost: 2 })).toBe(78)
    expect(bestGo([{ seconds: 58, lost: 2 }, { seconds: 63, lost: 0 }])).toEqual({ seconds: 63, lost: 0 })
    expect(bestGo([])).toBeUndefined()
  })

  it('allows three goes, and counts one that was walked away from', () => {
    let save = trialBegun(newSave(), WEEK)
    // The app was closed half way. That was go one.
    save = trialBegun(save, WEEK)
    const second = trialDone(save, WEEK, { seconds: 63.27, lost: 0 })
    expect(second.go).toEqual({ go: 2, seconds: 63.3, lost: 0 })
    expect(trialDone(second.save, WEEK, { seconds: 1, lost: 0 }).go).toBeUndefined()
    save = trialBegun(second.save, WEEK)
    expect(goesLeft(save, WEEK)).toBe(0)
    expect(trialBegun(save, WEEK)).toBe(save)
  })

  it('starts afresh on Monday', () => {
    const save = trialBegun(newSave(), WEEK)
    expect(goesLeft(save, '2026-12-28')).toBe(3)
    expect(thisWeek(save, '2026-12-28')).toEqual({ week: '2026-12-28', begun: 0, goes: [] })
  })
})

describe('the table', () => {
  const marcus = { id: '1', name: 'Marcus', best: { seconds: 62, lost: 0 } }
  const you = { id: '2', name: 'Jo', best: { seconds: 63, lost: 0 } }
  const leah = { id: '3', name: 'Leah', best: { seconds: 58, lost: 2 } }
  const dad = { id: '4', name: 'Dad' }

  it('puts the best first, strays and all, and those still to go last', () => {
    expect(placeRows([dad, leah, you, marcus]).map(row => [row.name, row.place])).toEqual([['Marcus', 1], ['Jo', 2], ['Leah', 3], ['Dad', undefined]])
  })

  it('shares a place for the same score', () => {
    const level = { ...you, best: { seconds: 52, lost: 1 } }
    expect(placeRows([marcus, level, leah]).map(row => row.place)).toEqual([1, 1, 3])
    expect(winnersOf([marcus, level, leah])).toEqual(['2', '1'])
  })

  it('has no winner until two people have had a go', () => {
    expect(winnersOf([marcus, dad])).toEqual([])
    expect(winnersOf([marcus, leah, dad])).toEqual(['1'])
  })
})

describe('what the table takes', () => {
  it('takes any go that could have happened, and nothing else', () => {
    const go = { week: WEEK, go: 1, seconds: 63.3, lost: 0 }
    expect(isPossible(go)).toBe(true)
    expect(isPossible({ ...go, seconds: trialFor(WEEK).seconds, lost: 60 })).toBe(true)
    for (const wrong of [{ go: 0 }, { go: 4 }, { go: 1.5 }, { lost: -1 }, { lost: 61 }, { seconds: 1 }, { seconds: 63.33 }, { seconds: 4000 }, { seconds: Number.NaN }])
      expect(isPossible({ ...go, ...wrong }), JSON.stringify(wrong)).toBe(false)
  })

  it('takes first names from anywhere', () => {
    for (const name of ['Jo', 'Siân', 'Anne-Marie', 'O’Neil', 'Mary Ann', 'Łukasz', '美咲', 'प्रिया'])
      expect(tidyName(` ${name}  `), name).toBe(name)
    for (const name of ['', '   ', '4', 'jo@example.com', '<b>', '-Jo', 'Bartholomew the Third', null, 7])
      expect(tidyName(name), String(name)).toBeUndefined()
  })

  it('adds each trial won once, and never takes one away', () => {
    const save = trialsWon(newSave(), ['2027-01-11', '2027-01-04'])
    expect(save.trialsWon).toEqual(['2027-01-04', '2027-01-11'])
    expect(trialsWon(save, ['2027-01-04'])).toBe(save)
    expect(trialsWon(save, [])).toBe(save)
  })
})
