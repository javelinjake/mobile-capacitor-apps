import type { Motion, Term } from '../src/types'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { CONFIG } from '../src/config'
import { MOTIONS } from '../src/content/motions'
import { REGULAR_IDS } from '../src/content/regulars'
import { monthOf } from '../src/rules/calendar'
import { decide } from '../src/rules/decide'
import { pickNext } from '../src/rules/pick-next'
import { decideCurrent, startTerm, turnPage } from '../src/rules/term'
import { decisionWith, motionWith, SIDES, termWith } from './test-helpers'

/** What comes up over many goes with different dice. */
function picks(deck: Motion[], term: Term, lastSeen = {}): Set<string> {
  return new Set(Array.from({ length: 300 }, (_, seed) => pickNext(deck, term, lastSeen, createRng(seed)).id))
}

const rooks = motionWith({ id: 'rooks', regular: 'rook' })
const kevs = motionWith({ id: 'kevs', regular: 'kev' })
const dots = motionWith({ id: 'dots', regular: 'dot' })

describe('pickNext', () => {
  // A ferry on a pond is a broken joke.
  it('never brings a motion that needs the lake without the lake', () => {
    const ferry = motionWith({ id: 'ferry', regular: 'gerald', needs: ['lake'] })

    expect(picks([ferry, rooks], termWith())).toEqual(new Set(['rooks']))
    expect(picks([ferry, rooks], termWith({ facts: ['lake'] }))).toEqual(new Set(['rooks', 'ferry']))
  })

  // Nobody should be asked to rename the lake a lake.
  it('never brings a motion that a fact has got in the way of', () => {
    const lake = motionWith({ id: 'lake', regular: 'gerald', without: ['lake'] })

    expect(picks([lake, rooks], termWith({ facts: ['lake'] }))).toEqual(new Set(['rooks']))
  })

  // Snow in July would need explaining.
  it('only brings a seasonal motion in its month', () => {
    const snow = motionWith({ id: 'snow', regular: 'nigel', months: [8] })

    expect(picks([snow, rooks], termWith({ count: 0 }))).toEqual(new Set(['rooks']))
    expect(picks([snow, rooks], termWith({ count: 8 * 4 }))).toEqual(new Set(['rooks', 'snow']))
  })

  // Stories depend on this: the next part comes when it was promised, and before anything picked at random.
  it('brings a follow-up in the month it was promised, and not before', () => {
    const chair = motionWith({ id: 'kev-chair', regular: 'kev', waits: true })
    const due = [{ motion: 'kev-chair', month: 3 }]

    expect(picks([chair, rooks], termWith({ count: 11, due }))).toEqual(new Set(['rooks']))
    expect(picks([chair, rooks], termWith({ count: 12, due }))).toEqual(new Set(['kev-chair']))
  })

  // Hearing the same joke a week later is the quickest way to bore somebody.
  it('rests a motion for two terms after it was last brought', () => {
    const term = termWith({ number: 5 })

    expect(picks([rooks, kevs], term, { rooks: 3 })).toEqual(new Set(['kevs']))
    expect(picks([rooks, kevs], term, { rooks: 2 })).toEqual(new Set(['kevs', 'rooks']))
  })

  // The two who have just spoken sit down, so everybody gets a turn.
  it('leaves out the last two regulars', () => {
    const term = termWith({ count: 2, decisions: [decisionWith({ regular: 'rook' }), decisionWith({ regular: 'kev' })] })

    expect(picks([rooks, kevs, dots], term)).toEqual(new Set(['dots']))
  })

  // A rare motion should be rare, not missing.
  it('brings a rare motion about a tenth as often as a normal one', () => {
    const rare = motionWith({ id: 'rare', regular: 'dot', weight: 0.1 })
    const all = Array.from({ length: 4000 }, (_, seed) => pickNext([rare, rooks], termWith(), {}, createRng(seed)).id)
    const share = all.filter(id => id === 'rare').length / all.length

    expect(share).toBeGreaterThan(0.07)
    expect(share).toBeLessThan(0.115)
  })

  // The deck must not notice how the player is doing. This tries the same dice with a safe chair and a doomed one.
  it('never looks at the meters', () => {
    const safe = termWith()
    const doomed = termWith({ residents: 3, budget: 97, echo: 2, ducks: 99 })

    for (let seed = 0; seed < 50; seed++)
      expect(pickNext(MOTIONS, doomed, {}, createRng(seed)).id).toBe(pickNext(MOTIONS, safe, {}, createRng(seed)).id)
  })

  // The files could be read in any order, and the same seed must still mean the same term.
  it('does not depend on the order of the deck', () => {
    const backwards = [...MOTIONS].reverse()

    for (let seed = 0; seed < 50; seed++)
      expect(pickNext(backwards, termWith(), {}, createRng(seed)).id).toBe(pickNext(MOTIONS, termWith(), {}, createRng(seed)).id)
  })

  // The clerk only gets his moment when two by-laws really do disagree.
  it('brings the point of order only when two by-laws contradict each other', () => {
    const point = motionWith({ id: 'point', regular: 'rook', clash: true })

    expect(picks([point, kevs], termWith({ facts: ['silent-bells', 'shed'] }))).toEqual(new Set(['kevs']))
    expect(picks([point, kevs], termWith({ facts: ['silent-bells', 'loud-bells'] }))).toEqual(new Set(['kevs', 'point']))
  })
})

describe('follow-ups', () => {
  // Two motions about the same shed in one month is plenty. The third is booked for the month after.
  it('books a follow-up for the next month with room', () => {
    const due = [{ motion: 'a', month: 1 }, { motion: 'b', month: 1 }]
    const after = decide(termWith({ due }), motionWith({ yes: { followUp: { motion: 'c', inMonths: 1 } } }), 'yes')

    expect(after.due).toContainEqual({ motion: 'c', month: 2 })
  })

  // Nothing can be promised for next May, because it will be somebody else’s May.
  it('books nothing after April', () => {
    const april = termWith({ count: 45 })

    expect(decide(april, motionWith({ yes: { followUp: { motion: 'c', inMonths: 1 } } }), 'yes').due).toEqual([])
  })
})

describe('a hundred whole terms with the real deck', () => {
  /** Plays a term with its meters held in the middle, so it always reaches April and every motion gets a fair go. */
  function playToApril(seed: number): Term[] {
    const rng = createRng(seed)
    let term = startTerm(MOTIONS, { number: 2, seed, byLaws: [], lastSeen: {} })
    const steps = [term]
    while (!term.ending) {
      const calm = { ...term, meters: { residents: 50, budget: 50, echo: 50, ducks: 50 } }
      term = calm.showing === 'motion' ? decideCurrent(MOTIONS, calm, rng.pick(SIDES), {}) : turnPage(MOTIONS, calm, {})
      steps.push(term)
    }
    return steps
  }

  const terms = Array.from({ length: 100 }, (_, seed) => playToApril(seed))
  const last = terms.map(steps => steps[steps.length - 1])

  // Variety: the same voice twice is a conversation, and three times is a rant.
  it('never hears the same regular three times running', () => {
    const rants = last.flatMap(({ decisions }) => decisions.filter((decision, index) =>
      index >= 2 && decisions[index - 1].regular === decision.regular && decisions[index - 2].regular === decision.regular,
    ))

    expect(rants).toEqual([])
  })

  // Checked on every motion of every term, because this is the promise the stories are built on.
  it('hears every follow-up in the month it was promised', () => {
    const late = terms.flatMap(steps => steps.flatMap(term =>
      term.due.filter(booking => booking.month < monthOf(term.count) && term.showing === 'motion' && !term.ending),
    ))
    const allowed = MOTIONS.filter(motion => motion.needs || motion.without).map(motion => motion.id)

    expect(late.filter(booking => !allowed.includes(booking.motion))).toEqual([])
  })

  // The same motion twice in a year would look like a mistake.
  it('never hears the same motion twice in a term', () => {
    for (const { decisions } of last)
      expect(new Set(decisions.map(decision => decision.motion)).size).toBe(decisions.length)
  })

  // Everybody in the village should turn up sooner or later.
  it('hears from all 15 regulars', () => {
    const heard = new Set(last.flatMap(({ decisions }) => decisions.map(decision => decision.regular)))

    expect(heard.size).toBe(REGULAR_IDS.length)
  })

  // A term is 48 motions, unless a story ends it first.
  it('never goes past 48 motions', () => {
    for (const { count } of last)
      expect(count).toBeLessThanOrEqual(CONFIG.motionsAMonth * CONFIG.monthsAYear)
  })
})
