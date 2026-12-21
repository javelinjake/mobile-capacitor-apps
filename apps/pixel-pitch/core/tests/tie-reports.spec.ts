import type { ClubState, CupRun, FlowContext, GameConfig, GauntletRun, KeeperTap, MatchReport, OwnedCard, TieGame, TieNews } from '../src'
import { describe, expect, it } from 'vitest'
import { advanceCups, commentarySeed, commentate, crewWeek, crewWeekStart, cupDay, cupTieKey, cupTieSettlement, DEFAULT_CONFIG, evenSnapshot, finishGauntletMatch, finishShootout, FOOTBALLERS, gauntletAutoPick, gauntletEvents, gauntletMomentConfig, gauntletWeek, kickOffGauntlet, lineupForMatch, newClubState, newLeagueState, perfectTaps, playCupTie, reportable, shootoutConfig, skipShootout, startShootout, tieFixture, tieReport, tieReports, withTeams } from '../src'

const config: GameConfig = { ...DEFAULT_CONFIG, gauntlet: { ...DEFAULT_CONFIG.gauntlet, enabled: true } }
const catalogue = withTeams(FOOTBALLERS, config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const MONDAY = crewWeekStart(crewWeek(Date.UTC(2026, 10, 11, 12), config) + 1, config) + 12 * HOUR
const look = { name: 'Harbour Town', crest: 4, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4' }

/** Forty footballers, one card each: enough for any side. */
const cards: OwnedCard[] = [...catalogue].filter(player => player.team).sort((a, b) => a.team!.localeCompare(b.team!) || a.id.localeCompare(b.id)).slice(0, 40).map((player, index) => ({ id: `c${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))

function club(overrides: Partial<ClubState> = {}): ClubState {
  const state = newClubState(MONDAY - 10 * DAY, config)
  return { ...state, formation: '2-2', lineup: ['c0', 'c1', 'c2', 'c3', 'c4'], coins: 100_000, league: { ...newLeagueState(MONDAY - 10 * DAY, config), tier: 5 }, ...overrides }
}
function running(state: ClubState, run: Partial<CupRun> = {}): ClubState {
  return { ...state, cups: { ...state.cups, run: { cup: 'floodlit-trophy', week: crewWeek(MONDAY, config), startDay: cupDay(MONDAY, config), tier: 4, status: 'playing', ties: [], shootout: null, ...run } } }
}
const context = (state: ClubState, now = MONDAY, clubId = 'club-t'): FlowContext => ({ state, cards, catalogue, players, config, clubId, now })
const write = (news: readonly TieNews[], state: ClubState, saved: (id: string) => MatchReport | null = () => null) => tieReports(news, { look, state, cards, players, config, saved })

/** A club whose first tie of the run ends level: the clubs differ only by id, which seeds the tie. */
function levelTie() {
  for (let index = 0; index < 400; index++) {
    const ctx = context(running(club()), MONDAY, `club-${index}`)
    const played = playCupTie(ctx)
    if (played.extra!.tie === null)
      return { ctx, played }
  }
  throw new Error('No level tie in 400 clubs.')
}

describe('cup tie reports', () => {
  it('reports a tie as the app tells it, with both sides and whether the club went through', () => {
    const state = running(club())
    const played = playCupTie(context(state))
    const game = played.ties![0] as TieGame
    expect(game).toMatchObject({ kind: 'played', id: cupTieKey(state.cups.run!, 1), competition: 'cup', at: MONDAY })
    const report = tieReport(game, { look, state, cards, players, config })
    const { outcome, opponent, tie } = played.extra!
    expect(report).toMatchObject({ id: game.id, competition: 'cup', revision: 1, score: [outcome.goalsFor, outcome.goalsAgainst], advanced: tie ? tie.result === 'win' : null })
    expect(report.ours).toMatchObject({ name: look.name, crest: look.crest, formation: '2-2' })
    expect(report.ours.players.map(player => player.playerId)).toEqual(['c0', 'c1', 'c2', 'c3', 'c4'].map(id => cards.find(card => card.id === id)!.playerId))
    expect(report.theirs).toMatchObject({ name: opponent.name, rating: opponent.rating, formation: opponent.lineup.formation })

    // The app's own telling, from what the tie answered.
    const fielded = lineupForMatch(state, cards, players, config)
    const ours = { formation: fielded.formation, players: [...fielded.players], names: [...(fielded.names ?? [])], bonus: fielded.bonus ?? 0 }
    const fixture = tieFixture({ key: cupTieKey(state.cups.run!, 1), ours, opponent: { name: opponent.name, rating: opponent.rating, formation: opponent.lineup.formation, names: opponent.lineup.names }, outcome, tier: state.league.tier, at: MONDAY })
    const told = commentate({ clubName: look.name, fixture: reportable(fixture), config, seed: commentarySeed(fixture) })
    expect(report.moments.map(({ replay: _replay, ...moment }) => moment)).toEqual(told)
    expect(told.length).toBeGreaterThan(2)
  })

  it('reports a level tie when played, and decides it with its shoot-out as the next revision', () => {
    const { ctx, played } = levelTie()
    const first = write(played.ties!, ctx.state)
    expect(first).toHaveLength(1)
    expect(first[0]).toMatchObject({ revision: 1, decidedBy: null, advanced: null, shootout: null })

    const started = startShootout({ ...ctx, state: played.state })
    const ticket = started.extra!.ticket
    const tuned = shootoutConfig(config, ticket)
    const taps = { penalties: perfectTaps('pens', ticket.seed, tuned) as number[], saves: perfectTaps('keeper', ticket.seed, tuned) as Array<KeeperTap | null> }
    const finished = finishShootout({ ...ctx, state: started.state, now: MONDAY + 3 * 60_000 }, taps)
    expect(finished.ties).toEqual([{ kind: 'settled', id: first[0].id, settled: { decidedBy: 'shootout', shootout: [5, 0], advanced: true } }])
    const decided = write(finished.ties!, ctx.state, id => (id === first[0].id ? first[0] : null))
    expect(decided).toEqual([{ ...first[0], revision: 2, decidedBy: 'shootout', shootout: [5, 0], advanced: true }])
    // Played and decided in one go (the catch-up), it is one report.
    expect(write([...played.ties!, ...finished.ties!], ctx.state)).toHaveLength(1)
    // A decided tie whose report is no longer kept writes nothing.
    expect(write(finished.ties!, ctx.state)).toEqual([])
  })

  it('decides a shoot-out left on ratings', () => {
    const { ctx, played } = levelTie()
    const skipped = skipShootout({ ...ctx, state: played.state })
    const { settled } = skipped.ties![0] as { settled: unknown }
    expect(settled).toEqual({ decidedBy: 'ratings', shootout: null, advanced: skipped.extra!.tie.result === 'win' })
  })

  it('reports the ties the catch-up plays, and decides one left level', () => {
    const state = running(club())
    const back = advanceCups({ state, lineup: evenSnapshot('2-2', 99), clubId: 'club-t', config, now: MONDAY + 2 * DAY })
    expect(back.ties.map(item => item.id)).toEqual([1, 2].map(round => cupTieKey(state.cups.run!, round)))
    expect(back.ties.every(item => item.kind === 'played' && item.at < MONDAY + 2 * DAY && item.settled)).toBe(true)

    const level = running(club(), { shootout: { goalsFor: 1, goalsAgainst: 1, started: false } })
    const decided = advanceCups({ state: level, lineup: { formation: '2-2', players: [], names: [], bonus: 0 }, clubId: 'club-t', config, now: MONDAY + DAY }).ties
    expect(decided[0]).toMatchObject({ kind: 'settled', id: cupTieKey(level.cups.run!, 1), settled: { decidedBy: 'ratings', shootout: null } })
  })

  it('reads how a tie was decided', () => {
    expect(cupTieSettlement({ result: 'win' })).toEqual({ decidedBy: null, shootout: null, advanced: true })
    expect(cupTieSettlement({ result: 'loss', shootout: 'ratings' })).toEqual({ decidedBy: 'ratings', shootout: null, advanced: false })
    expect(cupTieSettlement({ result: 'win', shootout: { for: 4, against: 2 } })).toEqual({ decidedBy: 'shootout', shootout: [4, 2], advanced: true })
    // Still level after the shoot-out: settled on ratings, with the shoot-out's score.
    expect(cupTieSettlement({ result: 'loss', shootout: { for: 3, against: 3 } })).toEqual({ decidedBy: 'ratings', shootout: [3, 3], advanced: false })
  })
})

describe('gauntlet match reports', () => {
  const WEEK = gauntletWeek(MONDAY, config)
  const run: GauntletRun = { week: WEEK, ladder: 'mixed', rung: 1, start: 1, winless: 0, played: 0, clearedAt: null, match: null }
  const lineup = gauntletAutoPick('2-2', context(club()), 'mixed')

  it('reports a finished match with its moment\'s goal, from the side it kicked off with', () => {
    const ctx = context(club())
    const kicked = kickOffGauntlet(ctx, run, '2-2', lineup).extra!
    expect(kicked.match.side).toEqual({ formation: '2-2', lineup })
    const { match } = kicked
    const taps = perfectTaps(match.moment.cabinet, match.moment.seed, gauntletMomentConfig(match.moment, config))
    const finished = finishGauntletMatch({ ...ctx, now: MONDAY + config.gauntlet.matchSeconds * 1000 }, kicked.run, taps)
    const game = finished.ties![0] as TieGame
    expect(game).toMatchObject({ id: `gauntlet:${match.id}`, key: `gauntlet:${match.seed}`, competition: 'gauntlet', strength: match.strength, at: match.kickoffAt })
    expect(game.outcome.goalsFor).toBe(finished.extra!.goalsFor)
    expect(game.outcome.events).toEqual(gauntletEvents(match, finished.extra!.scored))
    expect(game.settled).toEqual({ decidedBy: null, shootout: null, advanced: finished.extra!.cleared !== null })
    const report = tieReport(game, { look, state: ctx.state, cards, players, config })
    expect(report.ours.rating).toBe(match.strength)
  })

  it('reports none for a match kicked off before sides were kept', () => {
    const ctx = context(club())
    const kicked = kickOffGauntlet(ctx, run, '2-2', lineup).extra!
    const { side: _side, ...old } = kicked.match
    const finished = finishGauntletMatch({ ...ctx, now: MONDAY + config.gauntlet.matchSeconds * 1000 }, { ...kicked.run, match: old }, null)
    expect(finished.ties).toEqual([])
  })

  it('puts a scored moment\'s goal at its minute', () => {
    const match = { events: [{ minute: 10, side: 'for' as const, kind: 'goal' as const, slot: 2 }, { minute: 70, side: 'against' as const, kind: 'goal' as const, slot: 1 }], moment: { kind: 'penalty' as const, cabinet: 'pens' as const, minute: 40, difficulty: 1, boost: 0, seed: 's' } }
    expect(gauntletEvents(match, false)).toBe(match.events)
    expect(gauntletEvents(match, true).map(event => event.minute)).toEqual([10, 40, 70])
  })
})
