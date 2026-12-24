import type { Report } from '../src/report/report'
import type { Result, Save } from '../src/save/save'
import { addDays } from '@ld/utils/date/local-time'
import { describe, expect, it } from 'vitest'
import { FIRST_DAILY } from '../src/daily'
import { findDay } from '../src/days'
import { cupFinal } from '../src/days/cup-final'
import { ask, letItRun, moveOn, openUp } from '../src/grid/evening'
import { gustsFrom } from '../src/grid/wind'
import { canPlayDaily, dailyFinished, dailyPutDown, dayAfter, dayFinished, dayStarted, isBetter, isOpen, missedDailies, recordOf, shouldOffer } from '../src/save/progress'
import { decodeSave, newSave, SAVE_VERSION } from '../src/save/save'
import { weekOf } from '../src/save/week'

const TODAY = addDays(FIRST_DAILY, 5)
const bought: Save = { ...newSave(), unlocked: true }

function resultWith(change: Partial<Result> = {}): Result {
  return { won: 2, townsLit: 6, blackouts: 0, steady: 60, cost: 1, carbon: 6000, ...change }
}

/** A report with only what the save reads from it. */
function reportWith(change: Partial<Result> = {}): Report {
  const { won, townsLit, ...score } = resultWith(change)
  return { won, townsLit, score } as Report
}

describe('the twelve days', () => {
  it('opens three for everybody and the rest with the purchase', () => {
    expect(isOpen(newSave(), findDay('cup-final')!)).toBe(true)
    expect(isOpen(newSave(), findDay('windy-sunday')!)).toBe(false)
    expect(isOpen(bought, findDay('windy-sunday')!)).toBe(true)
  })

  it('counts a go when it starts, finished or not', () => {
    const save = dayStarted(dayStarted(newSave(), 'tuesday'), 'tuesday')
    expect(recordOf(save, 'tuesday')).toEqual({ tries: 2 })
    expect(recordOf(save, 'soap-night').tries).toBe(0)
  })

  it('keeps the best go, not the last one', () => {
    const good = dayFinished(newSave(), 'tuesday', reportWith({ won: 3 }))
    const after = dayFinished(good, 'tuesday', reportWith({ won: 1, blackouts: 2 }))
    expect(after.days.tuesday?.best?.won).toBe(3)
  })

  it('ranks by lights, then blackouts, then steadiness, then cost', () => {
    const best = resultWith()
    expect(isBetter(resultWith({ won: 3, blackouts: 1 }), best)).toBe(true)
    expect(isBetter(resultWith({ blackouts: 1, steady: 90 }), best)).toBe(false)
    expect(isBetter(resultWith({ steady: 61, cost: 2 }), best)).toBe(true)
    expect(isBetter(resultWith({ cost: 0.99 }), best)).toBe(true)
    expect(isBetter(best, best)).toBe(false)
  })

  // Six dark towns burn very little gas. That is not a greener way to run a country.
  it('counts carbon only when everybody stayed lit', () => {
    const dark = dayFinished(newSave(), 'tuesday', reportWith({ blackouts: 4, carbon: 3000 }))
    expect(dark.days.tuesday?.leastCarbon).toBeUndefined()
    const lit = dayFinished(dark, 'tuesday', reportWith({ carbon: 5500 }))
    expect(dayFinished(lit, 'tuesday', reportWith({ carbon: 5900 })).days.tuesday?.leastCarbon).toBe(5500)
  })

  it('knows what comes next', () => {
    expect(dayAfter('tuesday')?.id).toBe('soap-night')
    expect(dayAfter('new-years-eve')).toBeUndefined()
    expect(dayAfter('2027-01-01')).toBeUndefined()
  })

  it('offers the purchase once, after Cup final', () => {
    expect(shouldOffer(newSave(), 'soap-night')).toBe(false)
    expect(shouldOffer(newSave(), 'cup-final')).toBe(true)
    expect(shouldOffer({ ...newSave(), offered: true }, 'cup-final')).toBe(false)
    expect(shouldOffer(bought, 'cup-final')).toBe(false)
  })
})

describe('today’s grid', () => {
  const finished = openUp(cupFinal, TODAY)

  it('can be played once', () => {
    expect(canPlayDaily(newSave(), TODAY, TODAY)).toBe(true)
    const played = dailyFinished(newSave(), TODAY, reportWith({ won: 1 }), finished)
    expect(canPlayDaily(played, TODAY, TODAY)).toBe(false)
    expect(dailyFinished(played, TODAY, reportWith({ won: 3 }), finished).dailies[TODAY]?.won).toBe(1)
  })

  it('opens the missed ones with the purchase, and never tomorrow’s', () => {
    const yesterday = addDays(TODAY, -1)
    expect(canPlayDaily(newSave(), yesterday, TODAY)).toBe(false)
    expect(canPlayDaily(bought, yesterday, TODAY)).toBe(true)
    expect(canPlayDaily(bought, addDays(TODAY, 1), TODAY)).toBe(false)
    expect(canPlayDaily(bought, addDays(FIRST_DAILY, -1), TODAY)).toBe(false)
  })

  it('lists the missed ones, newest first', () => {
    const save = dailyFinished(newSave(), addDays(TODAY, -2), reportWith(), finished)
    expect(missedDailies(save, TODAY)).toEqual([-1, -3, -4, -5].map(ahead => addDays(TODAY, ahead)))
    expect(missedDailies(newSave(), FIRST_DAILY)).toEqual([])
  })

  // Started before midnight, it can be finished after.
  it('lets one that is under way be finished the next day', () => {
    const save = dailyPutDown(newSave(), TODAY, openUp(cupFinal, TODAY))
    expect(canPlayDaily(save, TODAY, addDays(TODAY, 1))).toBe(true)
    expect(dailyFinished(save, TODAY, reportWith(), finished).underWay).toBeUndefined()
  })

  it('does not lose one that is under way when another is finished', () => {
    const save = dailyPutDown(bought, TODAY, openUp(cupFinal, TODAY))
    expect(dailyFinished(save, FIRST_DAILY, reportWith(), finished).underWay?.date).toBe(TODAY)
  })

  // Its frequency line is on the share picture. A year of them would make the save slow to write.
  it('keeps the frequency line of the newest one only', () => {
    const today = dailyFinished(bought, TODAY, reportWith(), finished)
    expect(today.latest).toEqual({ date: TODAY, hertz: finished.diary.hertz, townsLost: finished.diary.townsLost })
    const missed = dailyFinished(today, FIRST_DAILY, reportWith(), openUp(cupFinal, FIRST_DAILY))
    expect(missed.latest?.date).toBe(TODAY)
  })

  // Walking out is not a way to get a second go. The country carries on without you.
  it('plays itself out when somebody walks away', () => {
    const gusts = gustsFrom(TODAY)
    let evening = ask(openUp(cupFinal, TODAY), { hydro: true })
    for (let count = 0; count < 100; count++)
      evening = moveOn(cupFinal, evening, gusts)
    const end = letItRun(cupFinal, evening)
    expect(end.grid.second).toBe(cupFinal.seconds)
    expect(end.wants.hydro).toBe(false)
    expect(end.grid.totals.blackouts).toBeGreaterThan(0)
  })
})

describe('the week', () => {
  it('runs Monday to Sunday', () => {
    expect(weekOf('2026-12-24')).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'])
    expect(weekOf('2026-12-27')[0]).toBe('2026-12-21')
    expect(weekOf('2026-12-28')[0]).toBe('2026-12-28')
  })
})

describe('the save', () => {
  it('comes back as it went in, with a daily half played', () => {
    const evening = moveOn(cupFinal, ask(openUp(cupFinal, TODAY), { gas: 9, imports: 1 }), gustsFrom(TODAY))
    const save = dailyPutDown(dayFinished(dayStarted(bought, 'tuesday'), 'tuesday', reportWith()), TODAY, evening)
    expect(decodeSave(JSON.parse(JSON.stringify(save)))).toEqual({ ok: true, save })
  })

  it('refuses one it cannot read', () => {
    expect(decodeSave({ ...newSave(), days: 'none' })).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSave(null)).toMatchObject({ ok: false, reason: 'invalid' })
  })

  it('knows one from a newer build, so it is never written over', () => {
    expect(decodeSave({ ...newSave(), version: SAVE_VERSION + 1 })).toMatchObject({ ok: false, reason: 'future' })
  })
})
