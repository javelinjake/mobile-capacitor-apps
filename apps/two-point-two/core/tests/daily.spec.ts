import type { Ending, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { addMate, bestPossible, checkResult, dailyFinished, dailyGo, dailyStarted, dailyState, FIRST_DAILY, newSave, pastDailies, resultToSend, tableFor, tidyName } from '../src'

const DAY = '2026-12-26'
const DONE: Ending = { parts: { jackUp: 214, nutOff: 431, swap: 702, nutOn: 618, jackDown: 222 } }
const LOST: Ending = { lost: { during: 'nutOn', early: 90, would: 2106, clicksLeft: 2 } }
const named: Save = { ...newSave(), name: 'Priya' }
const played = (ending: Ending) => dailyFinished(dailyStarted(named, DAY), DAY, ending)

describe('the one go', () => {
  it('is used up as soon as it starts, so closing the game counts', () => {
    const closed = dailyStarted(named, DAY)

    expect(dailyState(named, DAY, DAY)).toBe('ready')
    expect(dailyState(closed, DAY, DAY)).toBe('done')
    expect(dailyStarted(closed, DAY)).toBe(closed)
    expect(tableFor(closed, DAY)).toEqual([{ name: 'Priya', hands: 'three', isYou: true, walkedAway: true }])
    expect(resultToSend(closed, DAY)).toEqual({ name: 'Priya', date: DAY, hands: 'three' })
  })

  it('keeps the first result, whatever comes after', () => {
    const save = played(LOST)

    expect(dailyFinished(save, DAY, DONE)).toBe(save)
    expect(save.dailies[DAY]).toEqual({ made: 1, hands: 'three', ...LOST })
  })

  it('counts towards your times', () => {
    expect(played(DONE).times.three).toMatchObject({ best: 2187, goes: 1 })
  })

  it('is not there without having been started', () => {
    expect(dailyFinished(named, DAY, DONE)).toBe(named)
  })
})

describe('other days', () => {
  it('are open to anybody who has paid, except the ones to come', () => {
    const paid = { ...named, unlocked: true }

    expect(dailyState(named, FIRST_DAILY, DAY)).toBe('locked')
    expect(dailyState(paid, FIRST_DAILY, DAY)).toBe('ready')
    expect(dailyState(paid, '2026-12-27', DAY)).toBe('locked')
    expect(dailyState(paid, '2026-12-23', DAY)).toBe('locked')
    expect(dailyState(paid, 'tomorrow', DAY)).toBe('locked')
  })

  it('go back to the first', () => {
    expect(pastDailies(DAY)).toEqual(['2026-12-25', '2026-12-24'])
    expect(pastDailies(FIRST_DAILY)).toEqual([])
  })
})

describe('the table', () => {
  const withMates = (save: Save) => [
    { name: 'Dan', hands: 'three', time: 2309 } as const,
    { name: 'Dave', hands: 'three' } as const,
    { name: 'Al', hands: 'three' } as const,
    { name: 'Meg', hands: 'one', time: 5200 } as const,
  ].reduce((sofar, mate) => addMate(sofar, DAY, mate), save)

  it('is quickest first, then the lost wheels, then anybody who walked away', () => {
    expect(tableFor(withMates(played(DONE)), DAY).map(({ name }) => name)).toEqual(['Priya', 'Dan', 'Al', 'Dave'])
    expect(tableFor(withMates(dailyStarted(named, DAY)), DAY).map(({ name }) => name)).toEqual(['Dan', 'Al', 'Dave', 'Priya'])
  })

  it('keeps one finger apart from three, by how the go was played', () => {
    const switched = { ...withMates(played(DONE)), settings: { ...named.settings, oneFinger: true } }

    expect(tableFor(switched, DAY).map(({ name }) => name)).toContain('Dan')
    expect(tableFor(switched, DAY, 'one').map(({ name }) => name)).toEqual(['Meg'])
    expect(tableFor({ ...withMates(named), settings: switched.settings }, DAY).map(({ name }) => name)).toEqual(['Meg'])
  })

  it('takes the first thing a mate sends, because they only get one go too', () => {
    const save = withMates(named)

    expect(addMate(save, DAY, { name: 'Dave', hands: 'three', time: 2000 })).toBe(save)
  })
})

describe('a result somebody sent', () => {
  const sent = { name: 'Dan', date: DAY, hands: 'three', time: 2309 } as const

  it('goes in when it could have happened', () => {
    expect(checkResult(sent)).toEqual({ name: 'Dan', hands: 'three', time: 2309 })
    expect(checkResult({ name: ' Dan ', date: DAY, hands: 'one' })).toEqual({ name: 'Dan', hands: 'one' })
  })

  it('does not when nobody could have done it', () => {
    const best = bestPossible(dailyGo(DAY))

    expect(checkResult({ ...sent, time: best })).toBeDefined()
    expect(checkResult({ ...sent, time: best - 1 })).toBeUndefined()
    expect(checkResult({ ...sent, time: 2309.5 })).toBeUndefined()
    expect(checkResult({ ...sent, time: Number.NaN })).toBeUndefined()
    expect(checkResult({ ...sent, date: '2026-13-45' })).toBeUndefined()
    expect(checkResult({ ...sent, date: '2020-01-01' })).toBeUndefined()
    expect(checkResult({ ...sent, name: '  ' })).toBeUndefined()
  })
})

it('tidies a name to fit the table', () => {
  expect(tidyName('  Priya \n Patel ')).toBe('Priya Patel')
  expect(tidyName('A name that goes on and on')).toBe('A name that goes')
  expect(tidyName('\u200B')).toBeUndefined()
})
