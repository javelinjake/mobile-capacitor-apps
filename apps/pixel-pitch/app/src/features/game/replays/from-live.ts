import type { LiveMomentTrace, MatchReport, ReportMoment } from '@ld/pixel-pitch-core'
import type { Move, Track } from './moves'
import { PLAYED_FITS, REPLAY_VERSION } from '@ld/pixel-pitch-core'
import { BAR, foot, POST, runAt } from './moves'

// The manager's own go at a moment (`report.live`), drawn as they played it: the shot where theirs went, kept to the
// finish the match recorded. An illustration of their play, never a replay of the game's screen: the score and what
// it paid were settled by the play itself.

/** A missed go's own moment, as `missedMoments` makes it. */
const missedId = (trace: Pick<LiveMomentTrace, 'kind' | 'minute'>) => `live:${trace.kind}:${trace.minute}`

/** The manager's go at this moment, when it was theirs and there is a shot to draw. */
export function traceFor(report: MatchReport, moment: ReportMoment): LiveMomentTrace | null {
  return (report.live ?? []).find(trace => trace.minute === moment.minute && (
    // A moment they scored (or a goal they kept out): the report tells it as a played chance.
    (trace.outcome === 'scored' && moment.play?.played === trace.kind)
    // A save they missed: their goal stands, and it went where the shot went.
    || (trace.outcome === 'missed' && trace.kind === 'save' && moment.kind === 'goal' && moment.side === 'against')
    || moment.id === missedId(trace)
  )) ?? null
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** Whether the shot was between the posts and under the bar. */
export const onTarget = (shot: NonNullable<LiveMomentTrace['shot']>) => Math.abs(shot.across) <= 1 && shot.up <= 1

/**
 * The scene with its shot where the manager's went: in the frame for a goal or a save (a little inside the posts, so
 * the drawing still reads), past a post or over the bar when it missed the frame. Left and right as they saw it.
 */
export function placeShot(move: Move, shot: NonNullable<LiveMomentTrace['shot']>): Move {
  const x = shot.across * POST
  const z = shot.up * BAR
  if (move.id === 'goal' || move.id === 'save')
    return { ...move, target: [clamp(x, -POST + 0.35, POST - 0.35), move.target[1], clamp(z, 0.25, 2.3)] }
  if (move.id === 'wide') {
    // Over the bar: between the posts, above it. Wide: past the post it went by.
    const over = Math.abs(shot.across) <= 1
    return { ...move, target: over ? [clamp(x, -POST + 0.35, POST - 0.35), move.target[1], BAR + 0.5] : [Math.sign(x || 1) * Math.max(Math.abs(x), POST + 0.4), move.target[1], clamp(z, 0.2, BAR)] }
  }
  return move
}

/** The score once a minute has gone, ours first, from the report's events. */
function scoreAt(report: MatchReport, minute: number): [number, number] {
  const goals = report.events.filter(event => event.kind === 'goal' && event.minute <= minute)
  return [goals.filter(event => event.side === 'for').length, goals.filter(event => event.side === 'against').length]
}

const SETUP = { dribble: 'You take on the defence.', penalty: 'Penalty! You step up.', freekick: 'A free kick in range. You take it.' } as const

/**
 * A moment for each penalty or free kick the manager took and missed, which the written report leaves out (it only
 * tells what happened to the score): their own shot, saved, wide or over. The striker is the side's usual scorer.
 */
export function missedMoments(report: MatchReport, line: (trace: LiveMomentTrace) => string): ReportMoment[] {
  const ours = report.moments.find(moment => moment.side === 'for' && moment.cast)?.cast
  const keeper = Math.max(0, report.theirs.players.findIndex(player => player.role === 'GK'))
  const striker = ours?.p ?? Math.max(0, report.ours.players.length - 1)
  return (report.live ?? []).flatMap((trace) => {
    if (trace.outcome !== 'missed' || trace.kind === 'save' || (trace.kind === 'dribble' ? !trace.tackled : !trace.shot))
      return []
    const cast = { p: striker, q: ours?.q ?? striker, d: 1, gk: keeper }
    const moment: ReportMoment = {
      id: missedId(trace),
      minute: trace.minute,
      kind: 'miss',
      side: 'for',
      setup: SETUP[trace.kind],
      outcome: line(trace),
      score: scoreAt(report, trace.minute),
      cast,
      replay: {
        version: REPLAY_VERSION,
        family: PLAYED_FITS[trace.kind].family,
        variation: 'A',
        finish: 'miss',
        attacking: 'for',
        mirrored: false,
        cast,
        played: trace.kind,
        seed: missedId(trace),
        params: { pace: 0, aim: 0, height: 0, angle: 0 },
      },
    }
    return [moment]
  })
}

/** Fit the recorded route to the broadcast window, keeping the final lane at contact. */
export function reconstruct(move: Move, trace: LiveMomentTrace): Move {
  const placed = trace.shot ? placeShot(move, trace.shot) : move
  if (trace.kind === 'freekick' && trace.accuracy !== undefined)
    return { ...placed, bend: placed.bend * (0.7 + trace.accuracy / 10) }
  if (trace.keeper !== undefined) {
    const keeperReach = clamp(trace.keeper, -1, 1) * POST
    return { ...placed, keeperReach, wrongWay: placed.id !== 'save' && keeperReach * placed.target[0] < 0 }
  }
  if (trace.kind !== 'dribble' || !trace.lanes)
    return placed

  const { receive, shoot } = move
  const [, start] = runAt(move.runs[1], receive)
  const [, finish] = runAt(move.runs[1], shoot)
  const lanes = trace.lanes.length ? trace.lanes : [1]
  const count = Math.min(5, lanes.length)
  const path: Track = [[0, 0, start + receive * 2], [receive, 0, start]]
  for (let i = 1; i <= count; i++) {
    const u = i / count
    const lane = lanes[Math.ceil(u * lanes.length) - 1]
    path.push([receive + u * (shoot - receive), (lane - 1) * 1.25, start + u * (finish - start)])
  }
  const runs = [...move.runs]
  runs[1] = path
  const run = { ...move, runs }
  if (trace.outcome !== 'missed' || !trace.tackled)
    return run
  const [x, y] = foot(run, 1, shoot)
  const impact = shoot + 0.13
  runs[2] = [[0, x + 3, y - 4], [shoot - 0.5, x + 1.7, y - 1.4], [impact, x + 0.35, y - 0.5]]
  return { ...run, id: 'block', impact, target: [x, y - 0.5, 0.15], bend: 0, lift: 0, out: 2, up: 0.25 }
}
