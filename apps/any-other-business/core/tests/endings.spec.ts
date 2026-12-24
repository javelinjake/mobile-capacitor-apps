import type { Motion } from '../src/types'
import { describe, expect, it } from 'vitest'
import { CONTRADICTIONS, ENDING_IDS } from '../src/content/endings'
import { MOTIONS } from '../src/content/motions'
import { decide } from '../src/rules/decide'
import { decisions, decisionWith, motionWith, termWith } from './test-helpers'

function theMotion(id: string): Motion {
  return MOTIONS.find(motion => motion.id === id)!
}

describe('reaching April', () => {
  // Off by one is likely here, so this checks both sides of it.
  it('ends the year on the 48th motion and not the 47th', () => {
    const the47th = decide(termWith({ count: 46, decisions: decisions(46) }), motionWith(), 'yes')
    const the48th = decide(termWith({ count: 47, decisions: decisions(47) }), motionWith(), 'yes')

    expect(the47th.ending).toBeUndefined()
    expect(the48th.count).toBe(48)
    expect(the48th.ending).toBe('full-year')
  })

  // The ducks have to have loved you from the first motion of November, and not only at the end.
  it('makes an honorary duck of somebody the ducks have loved since November', () => {
    const loved = { after: { residents: 50, budget: 50, echo: 50, ducks: 85 } }
    const beforeNovember = decisions(24)
    const almost = [...beforeNovember, decisionWith(), ...decisions(22, loved)]

    const always = decide(termWith({ count: 47, ducks: 85, decisions: [...beforeNovember, ...decisions(23, loved)] }), motionWith(), 'yes')
    const notInNovember = decide(termWith({ count: 47, ducks: 85, decisions: almost }), motionWith(), 'yes')

    expect(always.ending).toBe('honorary-duck')
    expect(notInNovember.ending).toBe('full-year')
  })
})

describe('the endings for odd behaviour', () => {
  // Dot counts, whatever the three things were.
  it('lets Dot take over after three refusals', () => {
    const dot = motionWith({ regular: 'dot' })
    const refusedTwice = decisions(2, { regular: 'dot', side: 'no' })
    const refusedOnce = decisions(1, { regular: 'dot', side: 'no' })

    expect(decide(termWith({ count: 2, decisions: refusedTwice }), dot, 'no').ending).toBe('dot-relieved')
    expect(decide(termWith({ count: 1, decisions: refusedOnce }), dot, 'no').ending).toBeUndefined()
    expect(decide(termWith({ count: 2, decisions: refusedTwice }), dot, 'yes').ending).toBeUndefined()
  })

  // Olive only takes over from somebody who never told her no.
  it('lets Olive take over only if everything she asked was approved', () => {
    const meeting = theMotion('olive-meeting')
    const allApproved = termWith({ count: 3, decisions: decisions(3, { regular: 'olive' }) })
    const oneRefused = termWith({ count: 3, decisions: [...decisions(2, { regular: 'olive' }), decisionWith({ regular: 'olive', side: 'no' })] })

    expect(decide(allApproved, meeting, 'yes').ending).toBe('olive-better')
    expect(decide(oneRefused, meeting, 'yes').ending).toBeUndefined()
    expect(decide(allApproved, meeting, 'no').ending).toBeUndefined()
  })

  // The order matters: he has to own the lake first.
  it('lets the manor take the green once the lake is sold and the lights are on', () => {
    const lights = theMotion('light-manor')

    expect(decide(termWith({ facts: ['lake-sold'] }), lights, 'yes').ending).toBe('manor-annexed')
    expect(decide(termWith(), lights, 'yes').ending).toBeUndefined()
    expect(decide(termWith({ facts: ['lake-sold'] }), lights, 'no').ending).toBeUndefined()
  })

  // Finishing a story on the same motion that empties a meter should still feel like finishing the story.
  it('puts a story’s ending before a meter’s', () => {
    const third = motionWith({ yes: { ends: 'admiral', moves: { ducks: 40 } } })

    expect(decide(termWith({ ducks: 90 }), third, 'yes').ending).toBe('admiral')
  })

  // An ending nobody can reach would be a hole in the collection for ever.
  it('has a way to reach all 22', () => {
    const fromMotions = MOTIONS.flatMap(motion => [motion.yes.ends, motion.no.ends])
    const fromRules = [
      'residents-empty',
      'residents-full',
      'budget-empty',
      'budget-full',
      'echo-empty',
      'echo-full',
      'ducks-leave',
      'ducks-majority',
      'full-year',
      'honorary-duck',
      'dot-relieved',
      'olive-better',
      'manor-annexed',
    ]
    const reachable = new Set([...fromMotions, ...fromRules])

    expect(ENDING_IDS).toHaveLength(22)
    expect(ENDING_IDS.filter(id => !reachable.has(id))).toEqual([])
  })

  // Point of order needs two by-laws that disagree, so both halves of each pair must be things that can happen.
  it('can set both halves of every contradiction', () => {
    const settable = new Set(MOTIONS.flatMap(motion => [motion.yes.sets, motion.no.sets]))

    expect(CONTRADICTIONS.flat().filter(fact => !settable.has(fact))).toEqual([])
  })
})
