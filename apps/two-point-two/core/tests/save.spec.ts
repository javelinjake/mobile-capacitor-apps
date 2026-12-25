import type { Ending, Parts, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { AD_GAP, adShown, allBestParts, CARS, decodeSave, endingOf, GOES_KEPT, goFor, GOOD_LINES, isAdDue, lineFor, LOST_LINES, newSave, newStop, rememberEnding, SAVE_VERSION, sessionStarted, slowestPart, totalOf, usualTime } from '../src'
import { DESIGNED, designedTouches, hold, letGo, playAll, QUICKEST, swipe } from './test-helpers'

const PARTS: Parts = { jackUp: 214, nutOff: 431, swap: 702, nutOn: 618, jackDown: 222 }
const withTime = (extra: number): Ending => ({ parts: { ...PARTS, swap: PARTS.swap + extra } })
const LOST: Ending = { lost: { during: 'nutOn', early: 90, would: 2106, clicksLeft: 2 } }
const goes = (...endings: Ending[]) => endings.reduce<Save>((save, ending) => rememberEnding(save, 'three', ending), newSave())

describe('what came of a stop', () => {
  it('is five parts, or a wheel', () => {
    expect(endingOf(playAll(designedTouches, DESIGNED))).toEqual({ parts: PARTS })
    expect(endingOf(playAll([hold('jack', 0), hold('gun', 0), letGo('gun', 0.5), swipe(0.5), letGo('jack', 0.6)]))).toHaveProperty('lost.during', 'swap')
  })

  it('is nothing yet while it is going, and nothing to keep when only the end was practised', () => {
    expect(endingOf(newStop(QUICKEST))).toBeUndefined()
    const drop = newStop(QUICKEST, { jobs: ['jackUp', 'nutOn', 'jackDown'] })
    expect(endingOf({ ...drop, job: 'away' })).toBeUndefined()
  })
})

describe('your times', () => {
  it('keep the best, the usual and the wheels', () => {
    const { three } = goes(withTime(100), LOST, withTime(0), withTime(300), LOST).times

    expect(three).toMatchObject({ best: 2187, goes: 5, lost: 2, recent: [2287, null, 2187, 2487, null] })
    expect(usualTime(three)).toBe(2287)
  })

  it('have no usual before a stop has finished', () => {
    expect(usualTime(goes(LOST).times.three)).toBeUndefined()
    expect(usualTime(goes(withTime(0), withTime(101)).times.three)).toBe(2238)
  })

  it('add up the best of each job, from whichever stop it was in', () => {
    const { three } = goes({ parts: { ...PARTS, jackUp: 190 } }, { parts: { ...PARTS, swap: 600 } }).times

    expect(three.best).toBe(2187 - 102)
    expect(allBestParts(three)).toBe(2187 - 102 - 24)
  })

  it('are kept apart from the ones done with one finger', () => {
    const save = rememberEnding(goes(withTime(0)), 'one', withTime(3000))

    expect(save.times.one.best).toBe(5187)
    expect(save.times.three.best).toBe(2187)
  })

  it('do not grow for ever', () => {
    const { three } = goes(...Array.from({ length: GOES_KEPT + 5 }, (_, index) => withTime(index))).times

    expect(three.recent).toHaveLength(GOES_KEPT)
    expect(three.goes).toBe(GOES_KEPT + 5)
  })
})

describe('where the time went', () => {
  it('is the job furthest from their best', () => {
    expect(slowestPart(PARTS, { ...PARTS, swap: 600, nutOn: 580 }, QUICKEST)).toEqual({ job: 'swap', gap: 102 })
  })

  it('is measured against a good player when every job is a best', () => {
    expect(slowestPart({ ...PARTS, jackUp: 900 }, { ...PARTS, jackUp: 900 }, DESIGNED)).toEqual({ job: 'jackUp', gap: 680 })
  })

  it('is nowhere when there is nothing worth saying', () => {
    expect(slowestPart(PARTS, PARTS, DESIGNED)).toBeUndefined()
  })
})

describe('adverts', () => {
  const opened = 1_000_000
  const late = opened + 10 * AD_GAP
  const second = sessionStarted(sessionStarted(newSave()))

  it('are never shown the first time the game is open', () => {
    expect(isAdDue(sessionStarted(newSave()), late, opened)).toBe(false)
    expect(isAdDue(second, late, opened)).toBe(true)
  })

  it('are three minutes apart, and never straight after opening', () => {
    expect(isAdDue(second, opened + AD_GAP - 1, opened)).toBe(false)
    expect(isAdDue(adShown(second, late), late + AD_GAP - 1, opened)).toBe(false)
    expect(isAdDue(adShown(second, late), late + AD_GAP, opened)).toBe(true)
  })

  it('are gone for good once paid for', () => {
    expect(isAdDue({ ...second, unlocked: true }, late, opened)).toBe(false)
  })

  it('come back after the phone’s clock has been put back', () => {
    expect(isAdDue(adShown(second, late * 2), late, opened)).toBe(true)
  })
})

describe('the save', () => {
  it('comes back the same', () => {
    const save = goes(withTime(0), LOST)

    expect(decodeSave(JSON.parse(JSON.stringify(save)))).toEqual({ ok: true, save })
  })

  // The oldest save there is, as it was first written. It has to open in every version after.
  it('opens one from version 1', () => {
    const old = {
      version: 1,
      unlocked: true,
      hasLearned: true,
      car: 'tractor',
      times: { three: { recent: [2187, null], best: 2187, bestParts: PARTS, goes: 2, lost: 1 }, one: { recent: [], goes: 0, lost: 0 } },
      dailies: { '2026-12-24': { made: 1, hands: 'three', parts: PARTS }, '2026-12-25': { made: 1, hands: 'one' } },
      mates: { '2026-12-24': [{ name: 'Dan', hands: 'three', time: 2309 }, { name: 'Dave', hands: 'three' }] },
      name: 'Priya',
      sessions: 3,
      lastAdAt: 1_800_000_000_000,
      settings: { bigTargets: true, oneFinger: false, leftHanded: false, sound: true, shareCounts: false },
    }

    expect(decodeSave(old)).toEqual({ ok: true, save: old })
  })

  it('leaves one from a newer build alone', () => {
    expect(decodeSave({ ...newSave(), version: SAVE_VERSION + 1 })).toMatchObject({ ok: false, reason: 'future' })
  })

  it.each([null, 'hello', {}, { ...newSave(), car: 'ferry' }, { ...newSave(), sessions: -1 }])('does not trust %j', (raw) => {
    expect(decodeSave(raw)).toMatchObject({ ok: false, reason: 'invalid' })
  })
})

describe('what is said', () => {
  it('has twenty lines for a lost wheel and eight for a good time, all different', () => {
    expect(new Set(LOST_LINES).size).toBe(20)
    expect(new Set(GOOD_LINES).size).toBe(8)
  })

  it('is the same each time it is looked at', () => {
    expect(lineFor(GOOD_LINES, 11)).toBe(GOOD_LINES[3])
    expect(lineFor(LOST_LINES, 2106)).toBe(lineFor(LOST_LINES, 2106))
  })

  it('has one free car and four in the pack', () => {
    expect(CARS.filter(({ isBought }) => isBought)).toHaveLength(4)
  })
})

it('adds a stop up the same way round everywhere', () => {
  expect(totalOf(PARTS)).toBe(2187)
  expect(goFor(1).jackUp).toBe(120)
})
