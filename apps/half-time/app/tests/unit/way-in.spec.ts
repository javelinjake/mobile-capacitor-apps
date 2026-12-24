import { dailyFinished, dailyFor, dailyPutDown, FIRST_DAILY, newSave, openUp, reportOn } from '@ld/half-time-core'
import { addDays } from '@ld/utils/date/local-time'
import { describe, expect, it } from 'vitest'
import { wayInto } from '@/lib/way-in'

const TODAY = addDays(FIRST_DAILY, 3)
const YESTERDAY = addDays(TODAY, -1)
const fresh = newSave()
const paid = { ...fresh, unlocked: true }

function played(date: string, save = fresh) {
  const day = dailyFor(date)
  const evening = openUp(day, date)
  return dailyFinished(save, date, reportOn(day, evening), evening)
}

describe('the way in to a day', () => {
  it('opens the free days and today’s grid', () => {
    expect(wayInto('cup-final', fresh, TODAY)).toMatchObject({ day: { id: 'cup-final' } })
    expect(wayInto(TODAY, fresh, TODAY)).toMatchObject({ day: { id: TODAY } })
  })

  it('asks for the purchase at the locked ones, and not after', () => {
    expect(wayInto('heatwave', fresh, TODAY)).toEqual({ goTo: '/unlock?from=locked-day' })
    expect(wayInto(YESTERDAY, fresh, TODAY)).toEqual({ goTo: '/unlock?from=missed-day' })
    expect(wayInto('heatwave', paid, TODAY)).toMatchObject({ day: { id: 'heatwave' } })
    expect(wayInto(YESTERDAY, paid, TODAY)).toMatchObject({ day: { id: YESTERDAY } })
  })

  it('gives one go at a daily grid', () => {
    expect(wayInto(TODAY, played(TODAY), TODAY)).toEqual({ goTo: '/today' })
    expect(wayInto(YESTERDAY, played(YESTERDAY, paid), TODAY)).toEqual({ goTo: '/missed' })
  })

  it('lets one that was started before midnight be finished after it', () => {
    const save = dailyPutDown(fresh, YESTERDAY, openUp(dailyFor(YESTERDAY), YESTERDAY))
    expect(wayInto(YESTERDAY, save, TODAY)).toMatchObject({ day: { id: YESTERDAY } })
  })

  it('goes home from an address with no day at it', () => {
    for (const id of ['nonsense', addDays(TODAY, 1), addDays(FIRST_DAILY, -1), '2026-13-45'])
      expect(wayInto(id, paid, TODAY)).toEqual({ goTo: '/' })
  })
})
