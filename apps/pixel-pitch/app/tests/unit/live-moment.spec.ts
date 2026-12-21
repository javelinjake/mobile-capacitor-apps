import type { LiveMomentTrace, MatchReport } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { liveLine } from '@/features/game/components/full-time/live-line'
import { missedMoments, placeShot, traceFor } from '@/features/game/replays/from-live'
import { sceneOf } from '@/features/game/replays/from-report'
import { BAR, moves, POST } from '@/features/game/replays/moves'
import { sampleReport } from '@/features/game/replays/sample-report'

const goal = moves.find(move => move.id === 'goal')!
const trace = (patch: Partial<LiveMomentTrace>): LiveMomentTrace => ({ kind: 'penalty', minute: 88, outcome: 'missed', attempts: 1, ...patch })

/** A sample match with one of our goals told as a scored penalty, and a missed free kick. */
function playedReport(): MatchReport {
  for (let index = 0; index < 200; index++) {
    const report = sampleReport(`live-${index}`)
    const scored = report.moments.find(moment => moment.kind === 'goal' && moment.side === 'for' && moment.replay && !moment.filler)
    if (!scored)
      continue
    const moments = report.moments.map(moment => (moment === scored ? { ...moment, play: { ...moment.play!, played: 'penalty' as const } } : moment))
    return { ...report, moments, live: [trace({ minute: scored.minute, outcome: 'scored', shot: { across: -0.7, up: 0.8 }, keeper: 0.4 }), trace({ kind: 'freekick', minute: 70, shot: { across: 1.3, up: 0.85 }, accuracy: 0 })] }
  }
  throw new Error('No sample match with a goal of ours.')
}

describe('the manager\'s own moment in a replay', () => {
  it('puts a goal where the shot went, inside the frame', () => {
    const placed = placeShot(goal, { across: -0.7, up: 0.8 })
    expect(placed.target[0]).toBeCloseTo(-0.7 * POST)
    expect(placed.target[2]).toBeCloseTo(0.8 * BAR)
    // Right on the post still draws inside it.
    expect(Math.abs(placeShot(goal, { across: 1, up: 0 }).target[0])).toBeLessThan(POST)
  })

  it('draws the report\'s own moment with the manager\'s shot, and a missed one as its own moment', () => {
    const report = playedReport()
    const scored = report.moments.find(moment => traceFor(report, moment)?.outcome === 'scored')!
    const scene = sceneOf(report, scored)!
    expect(Math.sign(scene.move.target[0])).toBe(-1)
    expect(scene.move.target[2]).toBeCloseTo(0.8 * BAR)

    const [missed] = missedMoments(report, liveLine)
    expect(missed).toMatchObject({ id: 'live:freekick:70', kind: 'miss', side: 'for', outcome: 'It went wide of the right post.' })
    const wide = sceneOf(report, missed)!
    expect(wide.move.id).toBe('wide')
    expect(wide.move.target[0]).toBeGreaterThan(POST)
  })

  it('tells what happened in a line', () => {
    expect(liveLine(trace({ outcome: 'scored', shot: { across: -0.7, up: 0.8 } }))).toBe('You put it top left.')
    expect(liveLine(trace({ outcome: 'scored', attempts: 2, shot: { across: 0.1, up: 0.2 } }))).toBe('You put it down the middle. At the second go.')
    expect(liveLine(trace({ shot: { across: 0.6, up: 0.2 } }))).toBe('You went low right, and the keeper got there.')
    expect(liveLine(trace({ shot: { across: 0.2, up: 1.3 } }))).toBe('You put it over the bar.')
    expect(liveLine(trace({ kind: 'dribble', beaten: 3, tackled: true }))).toBe('Past 3 before the tackle came in.')
    expect(liveLine(trace({ kind: 'save', outcome: 'let-go', attempts: 0 }))).toBe('You let the save play out.')
    expect(liveLine(trace({ kind: 'dribble', outcome: 'expired', attempts: 0 }))).toBe('The run ran out before you got to it.')
  })
})

it('shows the recorded last lane and a defender taking the ball on failed dribbles', () => {
  const report = playedReport()
  for (const lane of [0, 2]) {
    report.live = [trace({ kind: 'dribble', beaten: 2, lanes: [1, lane], tackled: true })]
    const [miss] = missedMoments(report, liveLine)
    const { move } = sceneOf(report, miss)!
    expect(move.id).toBe('block')
    expect(Math.sign(move.runs[1].at(-1)![1])).toBe(lane - 1)
    expect(move.target[1]).toBeGreaterThan(0)
  }
})
