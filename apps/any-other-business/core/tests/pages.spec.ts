import type { Decision } from '../src/types'
import { describe, expect, it } from 'vitest'
import { PICTURE_IDS, STORY_PAGES, SWING_PAGES } from '../src/content/headlines'
import { MOTIONS } from '../src/content/motions'
import { dotsFor, leanOf } from '../src/rules/dots'
import { biggestSwing, echoOf } from '../src/rules/headlines'
import { lastMoves, minutesOf } from '../src/rules/minutes'
import { decideCurrent, startTerm, turnPage } from '../src/rules/term'
import { decisionWith, motionWith, termWith } from './test-helpers'

const start = { residents: 50, budget: 50, echo: 50, ducks: 50 }

/** Four decisions where the second is the big one, and it is about the car. */
const meeting: Decision[] = [
  decisionWith({ motion: 'rook-pen', regular: 'rook', after: { ...start, budget: 44 } }),
  decisionWith({ motion: 'car', regular: 'nigel', after: { ...start, budget: 44, residents: 72 } }),
  decisionWith({ motion: 'dot-rug', regular: 'dot', side: 'no', after: { ...start, budget: 44, residents: 64 } }),
  decisionWith({ motion: 'kev-fork', regular: 'kev', after: { ...start, budget: 40, residents: 64 } }),
]

describe('the dots', () => {
  // A small dot for a small change and a big one from 12. A dot never says which way.
  it('are small under 12 points, big from 12, and the same for up and down', () => {
    const choice = { label: 'Test', moves: { residents: -14, budget: 15, ducks: 8 } }

    // In May everything is 0.8 times as big, so 14 becomes 11 and 15 becomes 12.
    expect(dotsFor(choice, 0)).toEqual({ residents: 'small', budget: 'big', echo: 'none', ducks: 'small' })
  })

  // Checked on the 312 pixel card the designs use.
  it('show from 12 per cent of a drag, and letting go decides past 30 per cent', () => {
    expect(leanOf(37, 312)).toBeUndefined()
    expect(leanOf(38, 312)).toMatchObject({ side: 'yes', decides: false })
    expect(leanOf(-93, 312)).toMatchObject({ side: 'no', decides: false })
    expect(leanOf(-94, 312)).toMatchObject({ side: 'no', decides: true, stamp: 1 })
  })
})

describe('the minutes', () => {
  // The change shown is over the whole meeting, not the last motion.
  it('list the four motions and how far each meter moved over the meeting', () => {
    const minutes = minutesOf(termWith({ count: 4, showing: 'minutes', decisions: meeting, budget: 40, residents: 64 }))

    expect(minutes.month).toBe('May')
    expect(minutes.birds).toBe(4)
    expect(minutes.decisions.map(decision => decision.motion)).toEqual(['rook-pen', 'car', 'dot-rug', 'kev-fork'])
    expect(minutes.moves).toEqual([
      { meter: 'residents', value: 64, change: 14 },
      { meter: 'budget', value: 40, change: -10 },
      { meter: 'echo', value: 50, change: 0 },
      { meter: 'ducks', value: 50, change: 0 },
    ])
  })

  // “Show how far meters moved” is about the last vote only.
  it('can also say how far the last vote alone moved each meter', () => {
    const moves = lastMoves(termWith({ count: 4, showing: 'minutes', decisions: meeting, budget: 40, residents: 64 }))

    expect(moves.map(move => move.change)).toEqual([0, -4, 0, 0])
  })

  // The clerk worries about whichever meter is closest to an end.
  it('close with a line about the meter nearest an end', () => {
    const ducks = minutesOf(termWith({ count: 4, showing: 'minutes', decisions: meeting, ducks: 88, budget: 20 })).closingLine
    const calm = minutesOf(termWith({ count: 4, showing: 'minutes', decisions: meeting })).closingLine

    expect(ducks).toMatch(/duck|bench|gavel/)
    expect(calm).not.toBe(ducks)
  })

  // Opening the page again must not change what it says.
  it('say the same thing every time the page is opened', () => {
    const term = termWith({ count: 4, showing: 'minutes', decisions: meeting })

    expect(minutesOf(term)).toEqual(minutesOf(term))
  })

  // If the player told Mr Rook to stop writing, there is nothing to read.
  it('are blank once the minutes have been stopped', () => {
    expect(minutesOf(termWith({ count: 4, showing: 'minutes', decisions: meeting, facts: ['no-minutes'] })).written).toBe(false)
  })
})

describe('the Echo', () => {
  // The car moved the residents by 22, which is the most anything moved.
  it('leads with the biggest swing of the month', () => {
    const term = termWith({ count: 4, showing: 'echo', decisions: meeting })

    expect(biggestSwing(term, 0)).toMatchObject({ meter: 'residents', change: 22, decision: { motion: 'car' } })
    expect(echoOf(MOTIONS, term)).toMatchObject({ id: 'own-car', picture: 'car', regular: 'nigel' })
  })

  // Most motions have no page of their own, so the page says what happened and names the motion.
  it('writes a general page, with the motion’s title in it, for everything else', () => {
    const quiet = meeting.map(decision => decision.motion === 'car' ? { ...decision, motion: 'nigel-cobble' } : decision)
    const echo = echoOf(MOTIONS, termWith({ count: 4, showing: 'echo', decisions: quiet }))

    expect(echo.id).toMatch(/^residents-up/)
    expect(echo.story).toContain('“A missing cobble”')
  })

  // The small story is about somebody else, or the page would be all Nigel.
  it('puts somebody else in the small story', () => {
    const echo = echoOf(MOTIONS, termWith({ count: 4, showing: 'echo', decisions: meeting }))

    expect(echo.side.title).toBe('Clerk smiles')
  })

  // In most months the next motion follows straight after the minutes. In three of them, the paper comes first.
  it('comes out after the minutes in August, November and February, and in no other month', () => {
    const out = Array.from({ length: 11 }, (_, month) => month).filter((month) => {
      const minutes = termWith({ count: (month + 1) * 4, showing: 'minutes' })
      return turnPage(MOTIONS, minutes, {}).showing === 'echo'
    })

    expect(out).toEqual([3, 6, 9])
  })

  // Every page needs a picture that exists, a real motion behind it, and a name of its own for the counts.
  it('has at least 12 front pages, each with its own id, and only about real motions', () => {
    const swings = Object.values(SWING_PAGES).flatMap(({ up, down }) => [...up, ...down])
    const ids = [...STORY_PAGES, ...swings].map(page => page.id)
    const about = STORY_PAGES.flatMap(page => page.when.map(when => when.motion))

    expect(STORY_PAGES.length).toBeGreaterThanOrEqual(12)
    expect(new Set(ids).size).toBe(ids.length)
    expect(about.filter(id => !MOTIONS.some(motion => motion.id === id))).toEqual([])
    expect([...STORY_PAGES, ...swings].every(page => PICTURE_IDS.includes(page.picture))).toBe(true)
  })
})

describe('a meeting', () => {
  // Four motions, then the minutes. The next motion waits until the page is turned.
  it('shows the minutes after the fourth motion', () => {
    let term = startTerm(MOTIONS, { number: 2, seed: 9, byLaws: [], lastSeen: {} })
    for (let motion = 0; motion < 4; motion++)
      term = decideCurrent(MOTIONS, { ...term, meters: start }, 'yes', {})

    expect(term.showing).toBe('minutes')
    expect(decideCurrent(MOTIONS, term, 'yes', {})).toBe(term)
    expect(turnPage(MOTIONS, term, {}).showing).toBe('motion')
  })

  // Mr Rook teaches the swipe once, to somebody who has never played.
  it('opens the very first term with Mr Rook’s welcome, which changes nothing', () => {
    const first = startTerm(MOTIONS, { number: 1, seed: 9, byLaws: [], lastSeen: {} })
    const second = startTerm(MOTIONS, { number: 2, seed: 9, byLaws: [], lastSeen: {} })

    expect(first.current).toBe('welcome')
    expect(decideCurrent(MOTIONS, first, 'no', {}).meters).toEqual(start)
    expect(second.current).not.toBe('welcome')
  })

  // The same seed and the same choices give the same term, which is what makes a bug report worth having.
  it('can be replayed from its seed', () => {
    const play = () => {
      let term = startTerm(MOTIONS, { number: 2, seed: 77, byLaws: ['lake'], lastSeen: {} })
      for (let motion = 0; motion < 4 && !term.ending; motion++)
        term = decideCurrent(MOTIONS, term, 'yes', {})
      return term
    }

    expect(play()).toEqual(play())
  })
})

describe('motionWith', () => {
  // The helper is used everywhere, so a typo in it would quietly weaken every other test.
  it('changes only what it is given', () => {
    const motion = motionWith({ yes: { moves: { ducks: 3 } } })

    expect(motion.yes).toEqual({ label: 'Salt for Kev', moves: { ducks: 3 } })
    expect(motion.no.moves).toEqual({ budget: 8 })
  })
})
