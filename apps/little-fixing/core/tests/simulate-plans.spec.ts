import type { Kind } from '../src/simulate'
import { describe, expect, it } from 'vitest'
import { DAYS_IN_A_YEAR, isBuilt, monthOf, plans, printsFor, soFarOn, tallyOfPlans, village } from '../src'
import { BUILDS_THE_PLANS, BUILDS_THEM_SLOWLY, playThrough, roughWalks } from '../src/simulate'

/** A whole game by somebody who gets to the ending in November, and stays until everything on the board is built. */

/** The day of the light, and the day each of the twelve was finished, the soonest first. */
function finishing(kind: Kind, lastDay: number) {
  const { save, finished } = playThrough(village, roughWalks(village), kind, 1, lastDay)
  return { save, finished, light: save.fitted['lens-gear']!.day, days: plans.filter(({ id }) => isBuilt(save, id)).map(({ id }) => soFarOn(save, id).day!).toSorted((a, b) => a - b) }
}

describe('somebody who builds the village plans', () => {
  it('builds all twelve by the spring, with a few in the first days and never long until the next', () => {
    // 1. Set up: somebody who does everything
    const kind = BUILDS_THE_PLANS

    // 2. Do one thing: play until there is nothing left on the board
    const { save, finished, light, days } = finishing(kind, DAYS_IN_A_YEAR)
    const waits = days.map((day, index) => day - (days[index - 1] ?? light))

    // 3. Check: three in three days, the last in March or April, never much over a week (which is a month there) between two, and each paid for once
    expect([finished, tallyOfPlans(save)]).toEqual([true, { done: 12, of: 12 }])
    expect(days[2]! - light).toBeLessThanOrEqual(3)
    expect(['March', 'April']).toContain(monthOf(days.at(-1)!))
    expect(Math.max(...waits)).toBeLessThanOrEqual(8)
    for (const plan of plans)
      expect(soFarOn(save, plan.id)).toMatchObject({ money: plan.money, prints: printsFor(plan) })
    expect(save.cash).toBeGreaterThan(0)
  })

  it('gets there about a year after the light on two orders a week', () => {
    // 1. Set up: somebody who lets nearly every order go by
    const kind = BUILDS_THEM_SLOWLY

    // 2. Do one thing: play until there is nothing left on the board, for three years if it takes that
    const { finished, light, days } = finishing(kind, DAYS_IN_A_YEAR * 3)

    // 3. Check: all twelve, and in a year and a month at most
    expect([finished, days.length]).toEqual([true, 12])
    expect(days.at(-1)! - light).toBeLessThanOrEqual(DAYS_IN_A_YEAR + 7)
  })
})
