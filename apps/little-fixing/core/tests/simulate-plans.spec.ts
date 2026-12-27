import { describe, expect, it } from 'vitest'
import { plans, printsFor, soFarOn, tallyOfPlans, village } from '../src'
import { BUILDS_THE_PLANS, playThrough, roughWalks } from '../src/simulate'

/** A whole game by somebody who gets to the ending in November, and stays until everything on the board is built. */

describe('somebody who builds the village plans', () => {
  it('builds all twelve, with the money they have and the printers they have, and pays for each of them once', () => {
    // 1. Set up: somebody who does everything, and one ordinary village
    const walk = roughWalks(village)

    // 2. Do one thing: play it until there is nothing left on the board
    const { save, finished } = playThrough(village, walk, BUILDS_THE_PLANS, 1)

    // 3. Check: twelve of them, each with exactly what the board asks for, all after the light, and money left for a spool
    expect([finished, tallyOfPlans(save)]).toEqual([true, { done: 12, of: 12 }])
    for (const plan of plans) {
      expect(soFarOn(save, plan.id)).toMatchObject({ money: plan.money, prints: printsFor(plan) })
      expect(soFarOn(save, plan.id).day).toBeGreaterThan(save.fitted['lens-gear']!.day)
    }
    expect(save.cash).toBeGreaterThan(0)
  })
})
