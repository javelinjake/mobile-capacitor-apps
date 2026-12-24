import { describe, expect, it } from 'vitest'
import { METER_ENDINGS } from '../src/content/endings'
import { changeTo, decide, strength } from '../src/rules/decide'
import { METERS } from '../src/types'
import { motionWith, termWith } from './test-helpers'

describe('decide', () => {
  // Swapping these two by accident would be easy, and every motion in the game would be backwards.
  it('uses the yes numbers for approving and the no numbers for rejecting', () => {
    const motion = motionWith({ yes: { moves: { residents: 10 } }, no: { moves: { residents: -20 } } })

    expect(decide(termWith(), motion, 'yes').meters.residents).toBe(58)
    expect(decide(termWith(), motion, 'no').meters.residents).toBe(34)
  })

  // The whole balance of the game rests on these two numbers.
  it('makes changes 0.8 times as big in May and 1.35 times as big in April', () => {
    expect(strength(0)).toBeCloseTo(0.8)
    expect(strength(3)).toBeCloseTo(0.8)
    expect(strength(4)).toBeCloseTo(0.85)
    expect(strength(47)).toBeCloseTo(1.35)
  })

  // A meter that reads 104 per cent would look broken.
  it('never takes a meter below 0 or above 100', () => {
    const motion = motionWith({ yes: { moves: { residents: 40, budget: -40 } } })
    const { meters } = decide(termWith({ residents: 90, budget: 10 }), motion, 'yes')

    expect(meters.residents).toBe(100)
    expect(meters.budget).toBe(0)
  })

  // A motion that moves a meter by nothing should not say "down 0".
  it('calls no change 0, and never minus 0', () => {
    expect(Object.is(changeTo('echo', { label: 'Test', moves: {} }, 0), 0)).toBe(true)
  })

  // The old term is still on screen while the new one is worked out, so it has to stay as it was.
  it('leaves the term it was given alone', () => {
    const term = termWith()
    const before = structuredClone(term)
    decide(term, motionWith({ yes: { sets: 'lake', followUp: { motion: 'ferry', inMonths: 1 } } }), 'yes')

    expect(term).toEqual(before)
  })

  // Facts are how the pond stays a lake.
  it('remembers what a choice made true, and forgets what it undid', () => {
    const sets = decide(termWith({ facts: ['shed'] }), motionWith({ yes: { sets: 'lake' } }), 'yes')
    const clears = decide(termWith({ facts: ['shed', 'no-minutes'] }), motionWith({ yes: { clears: 'no-minutes' } }), 'yes')

    expect(sets.facts).toEqual(['shed', 'lake'])
    expect(clears.facts).toEqual(['shed'])
  })
})

describe('the ends of the meters', () => {
  // Eight checks in a loop: each meter, empty and full, has its own ending.
  for (const meter of METERS) {
    it(`gives ${meter} its own ending at each end`, () => {
      const empties = decide(termWith({ [meter]: 5 }), motionWith({ yes: { moves: { [meter]: -20 } } }), 'yes')
      const fills = decide(termWith({ [meter]: 92 }), motionWith({ yes: { moves: { [meter]: 18 } } }), 'yes')

      expect(empties.meters[meter]).toBe(0)
      expect(empties.ending).toBe(METER_ENDINGS[meter].empty)
      expect(fills.meters[meter]).toBe(100)
      expect(fills.ending).toBe(METER_ENDINGS[meter].full)
    })
  }

  // One point away is not the end. This goes red if somebody writes 99 where 100 should be.
  it('lets the term go on with a meter one point from the end', () => {
    const term = decide(termWith({ ducks: 91 }), motionWith({ yes: { moves: { ducks: 10 } } }), 'yes')

    expect(term.meters.ducks).toBe(99)
    expect(term.ending).toBeUndefined()
  })
})
