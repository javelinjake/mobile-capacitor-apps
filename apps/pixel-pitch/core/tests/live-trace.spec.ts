import type { AnyTaps, ClubState, FixtureResult, FlowContext, MatchEvent, MatchReport } from '../src'
import { describe, expect, it } from 'vitest'
import { chanceFor, DEFAULT_CONFIG, dribbleRun, expiredLive, finishChance, generateCatalogue, newClubState, passedTrace, perfectTaps, playConfig, scoreDribble, scoreKick, scorePenalties, startChance, takeMoments, withLiveTrace } from '../src'

const config = DEFAULT_CONFIG
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))

function fixture(no: number, goalsFor: number, goalsAgainst: number, kickoffAt = T0 - HOUR, tier = 1): FixtureResult {
  const events: MatchEvent[] = [
    ...Array.from({ length: goalsFor }, (_, goal) => ({ minute: 5 + goal * 7, side: 'for' as const, kind: 'goal' as const, slot: 3 })),
    ...Array.from({ length: goalsAgainst }, (_, goal) => ({ minute: 8 + goal * 9, side: 'against' as const, kind: 'goal' as const, slot: 4 })),
  ].sort((a, b) => a.minute - b.minute)
  const result = goalsFor > goalsAgainst ? 'win' : goalsFor === goalsAgainst ? 'draw' : 'loss'
  return {
    no,
    formation: '2-2',
    squads: { ours: [], theirs: [] },
    tier,
    kickoffAt,
    rival: { index: 0, name: 'Rival', formation: '2-2', rating: 50, att: 50, def: 50 },
    goalsFor,
    goalsAgainst,
    result,
    points: result === 'win' ? 3 : result === 'draw' ? 1 : 0,
    coins: result === 'win' ? 600 : result === 'draw' ? 400 : 250,
    events,
    warmupBonus: 0,
    promotedTo: null,
  }
}

const context = (state: ClubState, now = T0): FlowContext => ({ state, cards: [], catalogue, players: id => byId.get(id), config, clubId: 'club-1', now })
/** Banks one Big Chance from `match` and returns the club holding it. */
function holding(match: FixtureResult, patch: (state: ClubState) => ClubState = state => state) {
  const state = patch(newClubState(T0 - 2 * HOUR, config))
  return takeMoments(state, [match], 'club-1', config, T0).state
}

/** Starts the club's moment for `no`, then finishes it with a perfect play, or a play that misses. */
function play(state: ClubState, no: number, scoreIt: boolean) {
  const started = startChance(context(state), no).state
  const ticket = started.ticket!
  const tuned = playConfig(config, ticket)
  const taps = scoreIt ? perfectTaps(ticket.cabinet!, ticket.seed, tuned) : missTaps(ticket.cabinet!, ticket.seed, tuned)
  return finishChance(context(started, T0 + MINUTE), taps as AnyTaps)
}

/** A play that does not go in: a free kick far off the target, a penalty wide, over or saved, no dive at all. */
function missTaps(cabinet: string, seed: string, tuned: typeof config): AnyTaps {
  if (cabinet === 'keeper')
    return [null]
  // A run: stay put, or step into the first defender's lane as it arrives.
  if (cabinet === 'dribble') {
    const tackled = (moves: Array<{ ms: number, lane: number }>) => scoreDribble(seed, moves, tuned).total < tuned.minigames.dribble.defenders
    if (tackled([]))
      return []
    const first = dribbleRun(seed, tuned)[0]
    const moves = [{ ms: first.atMs + 50, lane: first.lane }]
    if (tackled(moves))
      return moves as AnyTaps
    throw new Error('No miss found.')
  }
  for (let ms = 150; ms < 20_000; ms += 10) {
    const score = cabinet === 'kick' ? scoreKick(seed, [ms], tuned).total : scorePenalties(seed, [ms], tuned).total
    if (score === 0)
      return [ms]
  }
  throw new Error('No miss found.')
}

describe('what the manager did in a moment', () => {
  // One match for each kind of moment, from the club's order: a goal against, so a save can come up too.
  const matches = Array.from({ length: 12 }, (_, no) => fixture(no, 0, 1))
  const kinds = matches.map(match => chanceFor(match, 'club-1', config, false, T0).kind)

  it('traces every kind of moment played, scored or missed, from the taps the server checks', () => {
    for (const kind of ['penalty', 'freekick', 'dribble', 'save'] as const) {
      const no = kinds.indexOf(kind)
      for (const scoreIt of [true, false]) {
        const { extra } = play(holding(matches[no]), no, scoreIt)
        const trace = extra!.trace
        expect(trace).toMatchObject({ kind, minute: chanceFor(matches[no], 'club-1', config, false, T0).minute, outcome: scoreIt ? 'scored' : 'missed', attempts: 1 })
        if (kind === 'dribble') {
          expect(trace.tackled).toBe(!scoreIt)
          expect(trace.beaten).toEqual(scoreIt ? config.moments.dribbleDefenders : expect.any(Number))
          expect(trace.shot).toBeUndefined()
        }
        else {
          expect(trace.shot).toEqual({ across: expect.any(Number), up: expect.any(Number) })
        }
        // A goal goes between the posts and under the bar.
        if (scoreIt && kind !== 'dribble' && kind !== 'save') {
          expect(Math.abs(trace.shot!.across)).toBeLessThanOrEqual(1)
          expect(trace.shot!.up).toBeLessThanOrEqual(1)
        }
        if (kind === 'penalty')
          expect(trace.keeper).toEqual(expect.any(Number))
        if (kind === 'freekick')
          expect(trace.accuracy).toBe(scoreIt ? 3 : 0)
        if (kind === 'save')
          expect(trace.keeper === undefined).toBe(!scoreIt)
      }
    }
  })

  it('keeps the latest go at a moment, a scored retry after a miss as the second attempt', () => {
    const report = { revision: 1, moments: [] } as unknown as MatchReport
    const missed = withLiveTrace(report, { kind: 'penalty', minute: 88, outcome: 'missed', attempts: 1, shot: { across: 1.2, up: 0.4 } })
    const scored = withLiveTrace(missed, { kind: 'penalty', minute: 88, outcome: 'scored', attempts: 2, shot: { across: -0.8, up: 0.9 } })
    expect(scored.revision).toBe(3)
    expect(scored.live).toEqual([{ kind: 'penalty', minute: 88, outcome: 'scored', attempts: 2, shot: { across: -0.8, up: 0.9 } }])
    // Let go after a miss: the miss's count stays.
    expect(withLiveTrace(missed, passedTrace({ kind: 'penalty', minute: 88 }, 'let-go')).live).toEqual([{ kind: 'penalty', minute: 88, outcome: 'let-go', attempts: 1 }])
    // Another moment of the same match is kept beside it.
    expect(withLiveTrace(scored, passedTrace({ kind: 'save', minute: 30 }, 'expired')).live).toHaveLength(2)
  })

  it('knows a live moment that ran out while the app was closed, and not one still open or played', () => {
    const live = chanceFor(fixture(0, 1, 1, T0 - 2 * MINUTE), 'club-1', config, true, T0)
    const before = { live }
    const after = takeMoments({ ...newClubState(T0, config), live }, [], 'club-1', config, live.expiresAt! + 1).state
    expect(after.live).toBeNull()
    expect(expiredLive(before, after, live.expiresAt! + 1)).toEqual(live)
    expect(expiredLive(before, before, live.expiresAt! - 1)).toBeNull()
    expect(expiredLive(before, { live: null }, live.expiresAt! - 1)).toBeNull()
  })
})
