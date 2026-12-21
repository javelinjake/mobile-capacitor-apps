import type { KeeperTap, LaneMove } from './arcade-games'
import type { AnyTaps } from './arcade-taps'
import type { Chance, ChanceKind, ClubState, Ticket } from './club-state'
import type { GameConfig } from './config'
import type { MatchReport } from './match-report'
import { keeperShots, scoreDribble } from './arcade-games'
import { kickAt, kickRounds, markerAt, penaltyRounds, penaltyShot } from './minigames'

// What the manager did in a live moment or Big Chance, kept on its match's report so the replay can show it: where the
// shot went and where the keeper was, the defenders beaten, or that it was let go or ran out. Worked out on the server
// from the taps it already checks (`finishChance`), with the same seed and difficulty; the taps themselves and the
// seed are not kept. It describes the play and never decides it: the score was settled by the play.

export type LiveOutcome = 'scored' | 'missed' | 'let-go' | 'expired'

export interface LiveMomentTrace {
  kind: ChanceKind
  /** The match minute of the moment. */
  minute: number
  outcome: LiveOutcome
  /** Goes at it: 2 after a free retry or one bought with an ad. 0 when it was let go or ran out. */
  attempts: number
  /**
   * Where the decisive shot crossed the line: `across` from -1 (left post) to 1 (right post), past them wide; `up`
   * from 0 (the ground) to 1 (the bar), above it over. Penalties, free kicks and saves.
   */
  shot?: { across: number, up: number }
  /** Penalty: where the keeper stood, -1 to 1. Save: where the manager reached for it. */
  keeper?: number
  /** Free kick: how close the strike was to the target, 0 (a miss) to 3 (perfect). */
  accuracy?: number
  /** Dribble: defenders got past, the lanes run through (0 is the left), and whether it ended in a tackle. */
  beaten?: number
  lanes?: number[]
  tackled?: boolean
}

const round2 = (value: number) => Math.round(value * 100) / 100
/** Goal units (0 at the left post to `width`) as -1 to 1. */
const across = (x: number, width: number) => round2(x / width * 2 - 1)

/** The action of the last attempt in a play, from its taps: what the replay draws. `config` is the play's own. */
export function traceAction(ticket: Pick<Ticket, 'cabinet' | 'seed'>, taps: AnyTaps, config: GameConfig): Omit<LiveMomentTrace, 'kind' | 'minute' | 'outcome' | 'attempts'> {
  const list = Array.isArray(taps) ? taps as unknown[] : []
  // A run can be clean without a lane change.
  if (ticket.cabinet === 'dribble') {
    const moves = list as LaneMove[]
    const result = scoreDribble(ticket.seed, moves, config)
    return { beaten: result.total, lanes: moves.map(move => move.lane), tackled: result.tackled }
  }
  const last = list.length - 1
  if (last < 0)
    return {}
  switch (ticket.cabinet) {
    case 'pens': {
      const { goalWidth, goalHeight } = config.minigames.pens
      const shot = penaltyShot(penaltyRounds(ticket.seed, config)[last], list[last] as number, config)
      return { shot: { across: across(shot.x, goalWidth), up: round2(shot.y / goalHeight) }, keeper: across(shot.keeper, goalWidth) }
    }
    case 'kick': {
      const { wide } = config.minigames.kick
      const bar = kickRounds(ticket.seed, config)[last]
      const ms = list[last] as number
      const accuracy = kickAt(bar, ms, config)
      // The aim runs a little past each post. Near the target it is a top corner; anywhere else, over the bar.
      return { shot: { across: round2((markerAt(bar, ms) - 0.5) / (0.5 - wide)), up: accuracy > 0 ? 0.85 : 1.15 }, accuracy }
    }
    case 'keeper': {
      const { width, height } = config.minigames.keeper
      const shot = keeperShots(ticket.seed, config)[last]
      const tap = list[last] as KeeperTap | null
      return { shot: { across: across(shot.x, width), up: round2(shot.y / height) }, ...(tap ? { keeper: across(tap.x, width) } : {}) }
    }
    default:
      return {}
  }
}

/** A moment played: scored or missed, on its `attempts`-th go. */
export function playedTrace(chance: Pick<Chance, 'kind' | 'minute' | 'retried'>, scored: boolean, action: ReturnType<typeof traceAction>): LiveMomentTrace {
  return { kind: chance.kind, minute: chance.minute, outcome: scored ? 'scored' : 'missed', attempts: chance.retried ? 2 : 1, ...action }
}

/** A moment let go ("Let it play", or no tap in time) or that ran out while the app was closed. */
export function passedTrace(chance: Pick<Chance, 'kind' | 'minute'>, outcome: 'let-go' | 'expired'): LiveMomentTrace {
  return { kind: chance.kind, minute: chance.minute, outcome, attempts: 0 }
}

/**
 * The report with a moment's trace on it, as the next revision: a later go at the same moment replaces the earlier
 * one, so a miss then a scored retry shows as scored at the second attempt.
 */
export function withLiveTrace(report: MatchReport, trace: LiveMomentTrace): MatchReport {
  const earlier = report.live ?? []
  const same = (entry: LiveMomentTrace) => entry.kind === trace.kind && entry.minute === trace.minute
  const before = earlier.find(same)
  // A let-go after a miss keeps the miss's count; a go counts itself (a retry is the second).
  const attempts = trace.attempts === 0 ? (before?.attempts ?? 0) : Math.max(trace.attempts, before?.attempts ?? 0)
  return { ...report, revision: report.revision + 1, live: [...earlier.filter(entry => !same(entry)), { ...trace, attempts }] }
}

/** The live moment a catch-up let run out: there before, past its time now, and gone after. */
export function expiredLive(before: Pick<ClubState, 'live'>, after: Pick<ClubState, 'live'>, now: number): Chance | null {
  const live = before.live
  if (!live || live.expiresAt === null || live.expiresAt > now)
    return null
  return after.live?.fixtureNo === live.fixtureNo && after.live.minute === live.minute ? null : live
}
