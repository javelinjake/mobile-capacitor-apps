import type { ClubState, CupRun, CupSide, FlowContext, KeeperTap, LineupSnapshot } from '../src'
import { describe, expect, it } from 'vitest'
import { advanceCups, crewWeek, crewWeekStart, cupDay, cupForTier, cupOpponent, cupRating, cupSidesWanted, cupToEnter, cupView, DEFAULT_CONFIG, evenSnapshot, finishShootout, FOOTBALLERS, isGameRuleError, newClubState, newLeagueState, nextCupDayStart, perfectTaps, pickCupSides, playCupTie, ratingsChance, settleTie, shootoutConfig, skipShootout, startShootout, syncClub, upgradeState, withTeams } from '../src'

const config = DEFAULT_CONFIG
const catalogue = withTeams(FOOTBALLERS, config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const DAY = 24 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000
/** Noon on a Monday, UK time. */
const MONDAY = crewWeekStart(crewWeek(Date.UTC(2026, 10, 11, 12), config) + 1, config) + 12 * HOUR
const strong = evenSnapshot('2-2', 99)
const weak = evenSnapshot('2-2', 30)

function club(tier: number, overrides: Partial<ClubState> = {}): ClubState {
  const state = newClubState(MONDAY - 10 * DAY, config)
  return { ...state, league: { ...newLeagueState(MONDAY - 10 * DAY, config), tier }, ...overrides }
}
const cups = (state: ClubState, now: number, lineup: LineupSnapshot = strong) => advanceCups({ state, lineup, clubId: 'club-c', config, now })
const context = (state: ClubState, now: number): FlowContext => ({ state, cards: [], catalogue, players: id => byId.get(id), config, clubId: 'club-c', now })
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : `other: ${String(error)}`
  }
}
function running(state: ClubState, run: Partial<CupRun> = {}): ClubState {
  return {
    ...state,
    cups: { ...state.cups, run: { cup: 'floodlit-trophy', week: crewWeek(MONDAY, config), startDay: cupDay(MONDAY, config), tier: state.league.tier, status: 'playing', ties: [], shootout: null, ...run } },
  }
}

describe('which cup a club plays', () => {
  it('has a cup for every league level', () => {
    expect([1, 2, 3].map(tier => cupForTier(tier, config)?.id)).toEqual(['park-shield', 'park-shield', 'park-shield'])
    expect([4, 6].map(tier => cupForTier(tier, config)?.id)).toEqual(['floodlit-trophy', 'floodlit-trophy'])
    expect([7, 11].map(tier => cupForTier(tier, config)?.id)).toEqual(['stadium-cup', 'stadium-cup'])
    expect([12, 20].map(tier => cupForTier(tier, config)?.id)).toEqual(['grand-cup', 'grand-cup'])
  })

  it('plays the Park Shield once, from the first day, on the sync after the one that first sees the club', () => {
    const first = cups(club(1), MONDAY)
    expect(first.state.cups.firstDay).toBe(cupDay(MONDAY, config))
    // The first sync enters nothing: the api looks for real sides only for a club it has seen.
    expect(first.state.cups.run).toBeNull()
    const next = cups(first.state, MONDAY + 60_000)
    expect(next.state.cups.run).toMatchObject({ cup: 'park-shield', week: -1, startDay: cupDay(MONDAY, config), status: 'playing' })
    expect(next.state.cups.once).toEqual(['park-shield'])
    // Played out over three days and done: never entered again.
    const done = cups(next.state, MONDAY + 5 * DAY)
    expect(done.played.length).toBeGreaterThanOrEqual(1)
    expect(done.state.cups.run?.status).not.toBe('playing')
    expect(cups(done.state, MONDAY + 20 * DAY).state.cups.run).toBe(done.state.cups.run)
  })

  it('waits `startAfterDays` for a once-only cup that asks for it', () => {
    const later = { ...config, cups: { ...config.cups, levels: config.cups.levels.map(cup => (cup.id === 'park-shield' ? { ...cup, startAfterDays: 2 } : cup)) } }
    const first = advanceCups({ state: club(1), lineup: evenSnapshot('2-2', 60), clubId: 'club-w', config: later, now: MONDAY })
    expect(advanceCups({ state: first.state, lineup: evenSnapshot('2-2', 60), clubId: 'club-w', config: later, now: MONDAY + DAY }).state.cups.run).toBeNull()
    expect(advanceCups({ state: first.state, lineup: evenSnapshot('2-2', 60), clubId: 'club-w', config: later, now: MONDAY + 2 * DAY }).state.cups.run?.cup).toBe('park-shield')
  })

  it('starts a weekly cup on the first visit of the week, while there are days enough to play it out', () => {
    const floodlit = club(4, { cups: { run: null, once: [], firstDay: 0 } })
    expect(cupToEnter(floodlit, MONDAY, config)).toMatchObject({ cup: 'floodlit-trophy', startDay: cupDay(MONDAY, config), tier: 4 })
    // Four rounds: Thursday still fits (Thursday to Sunday), Friday does not.
    expect(cupToEnter(floodlit, MONDAY + 3 * DAY, config)).not.toBeNull()
    expect(cupToEnter(floodlit, MONDAY + 4 * DAY, config)).toBeNull()
    // One a week, even after going out on Monday.
    const out = running(floodlit, { status: 'out' })
    expect(cupToEnter(out, MONDAY + DAY, config)).toBeNull()
    expect(cupToEnter(out, MONDAY + 7 * DAY, config)).toMatchObject({ week: crewWeek(MONDAY, config) + 1 })
  })

  it('rates the sides from the club\'s strength when it entered, or the tier\'s rivals if stronger', () => {
    const entered = cups(club(4, { cups: { run: null, once: [], firstDay: 0 } }), MONDAY, strong).state.cups.run!
    expect(entered.strength).toBeCloseTo(99, 0)
    expect(cupOpponent(entered, 1, config).rating).toBe(Math.round(entered.strength! + config.cups.firstOffset))
    const weakRun = cups(club(4, { cups: { run: null, once: [], firstDay: 0 } }), MONDAY, weak).state.cups.run!
    expect(cupOpponent(weakRun, 1, config).rating).toBe(cupRating(4, 1, config))
  })

  it('finishes a cup entered before a promotion, at the strength it was entered at', () => {
    const promoted = running(club(7), { tier: 4 })
    expect(cupToEnter(promoted, MONDAY + DAY, config)).toBeNull()
    expect(cupOpponent(promoted.cups.run!, 1, config).rating).toBe(cupOpponent({ ...promoted.cups.run!, tier: 4 }, 1, config).rating)
    expect(cupOpponent(promoted.cups.run!, 2, config).rating).toBe(cupRating(4, 2, config))
    expect(cupOpponent(promoted.cups.run!, 2, config).rating).toBeGreaterThan(cupOpponent(promoted.cups.run!, 1, config).rating)
  })
})

describe('playing the ties', () => {
  it('plays today\'s tie once, and tomorrow\'s tomorrow', () => {
    const state = running(club(4))
    const played = playCupTie(context(state, MONDAY))
    const { outcome, tie } = played.extra!
    expect(outcome.events.length).toBeGreaterThanOrEqual(0)
    if (tie)
      expect(code(() => playCupTie(context(played.state, MONDAY + HOUR)))).toBe(tie.result === 'win' ? 'cup-tomorrow' : 'no-cup')
    else
      expect(code(() => playCupTie(context(played.state, MONDAY + HOUR)))).toBe('cup-shootout')
  })

  it('plays the days a player was away, and leaves today\'s tie to them', () => {
    const state = running(club(4))
    const back = cups(state, MONDAY + 2 * DAY)
    expect(back.played.map(tie => tie.round)).toEqual([1, 2])
    expect(back.played.every(tie => tie.auto)).toBe(true)
    expect(back.state.cups.run?.ties).toHaveLength(2)
  })

  it('plays a run the same whether the player looks in every day or once at the end', () => {
    const state = running(club(4))
    let pieces = state
    for (let day = 1; day <= 5; day++)
      pieces = cups(pieces, MONDAY + day * DAY - HOUR).state
    const once = cups(state, MONDAY + 5 * DAY - HOUR).state
    expect(pieces.cups.run).toEqual(once.cups.run)
    expect(pieces.coins).toBe(once.coins)
  })

  it('pays more each round, and the winner\'s rewards and a trophy for the final', () => {
    let state = running(club(4, { coins: 0 }))
    const coins: number[] = []
    for (let round = 1; round <= 4; round++) {
      const before = state.coins
      state = settleTie(state, { round, day: cupDay(MONDAY, config) + round - 1, opponent: 'X', rating: 70, goalsFor: 2, goalsAgainst: 1, result: 'win' }, MONDAY, config).state
      coins.push(state.coins - before)
    }
    expect(coins).toEqual([800, 1600, 2400, 3200 + 5000])
    expect(state.starPacks).toBe(1)
    expect(state.cups.run?.status).toBe('won')
    expect(state.trophies.at(-1)).toEqual({ tier: 4, at: MONDAY, cup: 'floodlit-trophy' })
  })

  it('puts a club out when it loses', () => {
    const out = settleTie(running(club(4)), { round: 1, day: 0, opponent: 'X', rating: 70, goalsFor: 0, goalsAgainst: 1, result: 'loss' }, MONDAY, config)
    expect(out.state.cups.run?.status).toBe('out')
    expect(out.rewards).toEqual([])
  })

  it('is won by a strong line-up more often than a weak one', () => {
    const wins = (lineup: LineupSnapshot) => Array.from({ length: 40 }, (_, index) => {
      const state = running(club(4), { startDay: cupDay(MONDAY, config) - 4 - index * 7, week: index })
      // The finished run, before this week's cup is entered.
      return cups(state, MONDAY, lineup).played.some(tie => tie.round === 4 && tie.result === 'win')
    }).filter(Boolean).length
    expect(wins(strong)).toBeGreaterThan(wins(weak))
    expect(wins(strong)).toBeGreaterThan(20)
  })
})

describe('the shoot-out', () => {
  const level = (state: ClubState) => running(state, { shootout: { goalsFor: 1, goalsAgainst: 1, started: false } })
  const taps = (seed: string, saveAll: boolean) => {
    const tuned = shootoutConfig(config, { tier: 4 })
    return { penalties: perfectTaps('pens', seed, tuned) as number[], saves: saveAll ? perfectTaps('keeper', seed, tuned) as Array<KeeperTap | null> : Array.from({ length: 5 }, () => null) }
  }

  it('is five penalties then five saves, replayed by the server', () => {
    const started = startShootout(context(level(club(4)), MONDAY))
    const ticket = started.extra!.ticket
    expect(ticket.kind).toBe('shootout')
    const done = finishShootout(context(started.state, MONDAY + 3 * 60_000), taps(ticket.seed, true))
    expect(done.extra).toMatchObject({ for: 5, against: 0, onRatings: false })
    expect(done.extra!.tie).toMatchObject({ round: 1, goalsFor: 1, goalsAgainst: 1, shootout: { for: 5, against: 0 }, result: 'win' })
    expect(done.state.ticket).toBeNull()
    expect(done.state.cups.run?.shootout).toBeNull()
  })

  it('goes to ratings when it is still level', () => {
    const started = startShootout(context(level(club(4)), MONDAY))
    const done = finishShootout(context(started.state, MONDAY + 3 * 60_000), taps(started.extra!.ticket.seed, false))
    expect(done.extra).toMatchObject({ for: 5, against: 5, onRatings: true })
  })

  it('cannot be played again once started and left', () => {
    const started = startShootout(context(level(club(4)), MONDAY))
    // Straight after a crash: the same go.
    expect(startShootout(context(started.state, MONDAY + 1000)).extra!.ticket).toEqual(started.extra!.ticket)
    const elsewhere = { ...started.state, ticket: { ...started.extra!.ticket, kind: 'kick' as const, seed: 'other' } }
    expect(code(() => startShootout(context(elsewhere, MONDAY + 2000)))).toBe('shootout-started')
    expect(code(() => finishShootout(context(elsewhere, MONDAY + 3 * 60_000), taps(started.extra!.ticket.seed, true)))).toBe('no-ticket')
    // It is settled on ratings.
    const skipped = skipShootout(context(elsewhere, MONDAY + 3000))
    expect(skipped.extra!.tie.shootout).toBe('ratings')
    expect(skipped.state.ticket?.seed).toBe('other')
  })

  it('is settled on ratings by the catch-up when the day goes, and its play goes too', () => {
    const started = startShootout(context(level(club(4)), MONDAY))
    const back = cups(started.state, MONDAY + DAY)
    expect(back.played[0]).toMatchObject({ round: 1, shootout: 'ratings', auto: true })
    expect(back.state.ticket).toBeNull()
  })

  it('favours the stronger side on ratings, within bounds', () => {
    expect(ratingsChance(80, 80, config)).toBe(0.5)
    expect(ratingsChance(85, 80, config)).toBeCloseTo(0.65)
    expect(ratingsChance(200, 80, config)).toBe(0.8)
    expect(ratingsChance(0, 80, config)).toBe(0.2)
  })
})

describe('the cups tab and saves', () => {
  it('shows today\'s tie, or the next cup', () => {
    const view = cupView(running(club(4)), MONDAY, config)
    expect(view.today).toMatchObject({ round: 1, shootout: null })
    expect(view.rounds).toBe(4)
    const after = cupView(running(club(4), { status: 'out' }), MONDAY + DAY, config)
    expect(after.today).toBeNull()
    expect(after.next).toEqual({ cup: expect.objectContaining({ id: 'floodlit-trophy' }), day: cupDay(MONDAY + 7 * DAY, config) })
  })

  it('gives an older save no cup yet, and syncClub sees the club for the first time', () => {
    const { cups: _cups, ...old } = club(1)
    const upgraded = upgradeState(old, config)
    expect(upgraded.cups).toEqual({ run: null, once: [], firstDay: -1 })
    const synced = syncClub({ state: upgraded, cards: [], players: id => byId.get(id), clubId: 'club-c', config, now: MONDAY })
    expect(synced.state.cups.firstDay).toBe(cupDay(MONDAY, config))
  })
})

describe('real clubs in level cups', () => {
  const side = (name: string, rating: number): CupSide => ({ name, crest: 1, kitPrimary: '#000000', kitSecondary: '#ffffff', rating, lineup: evenSnapshot('2-2', rating) })
  const floodlit = cupForTier(4, config)!

  it('meets, each round, one of the clubs nearest its rating, never the same one twice', () => {
    const targets = [1, 2, 3, 4].map(round => cupRating(4, round, config))
    const pool = targets.flatMap(target => [side(`A${target}`, target), side(`B${target}`, target + 1), side(`C${target}`, target - 1)])
    const sides = pickCupSides(pool, floodlit, 4, 'salt', config)
    expect(sides).toHaveLength(4)
    sides.forEach((chosen, index) => expect(Math.abs(chosen!.rating - targets[index])).toBeLessThanOrEqual(config.cups.real.within))
    expect(new Set(sides).size).toBe(4)
    // The same week's salt, the same clubs; another week's may differ.
    expect(pickCupSides(pool, floodlit, 4, 'salt', config)).toEqual(sides)
  })

  it('falls back to the computer side when no club is near enough', () => {
    const sides = pickCupSides([side('Far Away', 10)], floodlit, 4, 'salt', config)
    expect(sides).toEqual([null, null, null, null])
  })

  it('plays a round against a real club\'s line-up, with its name, crest and kit', () => {
    const real = side('Rival Rovers', 70)
    const state = running(club(4), { sides: [real, null, null, null] })
    expect(cupOpponent(state.cups.run!, 1, config)).toMatchObject({ name: 'Rival Rovers', rating: 70, club: { crest: 1 } })
    expect(cupOpponent(state.cups.run!, 2, config).club).toBeUndefined()
  })

  it('takes the sides found for a cup only when the club enters that cup at that tier', () => {
    const fresh = club(4, { cups: { run: null, once: [], firstDay: 0 } })
    expect(cupSidesWanted(fresh, MONDAY, config)).toMatchObject({ cup: { id: 'floodlit-trophy' }, tier: 4 })
    const sides = [side('Rival Rovers', 70), null, null, null]
    const entered = advanceCups({ state: fresh, lineup: strong, clubId: 'club-c', config, now: MONDAY, sides: { cup: 'floodlit-trophy', tier: 4, sides } })
    expect(entered.state.cups.run?.sides).toEqual(sides)
    expect(cupSidesWanted(entered.state, MONDAY, config)).toBeNull()
    const wrongTier = advanceCups({ state: fresh, lineup: strong, clubId: 'club-c', config, now: MONDAY, sides: { cup: 'floodlit-trophy', tier: 5, sides } })
    expect(wrongTier.state.cups.run?.sides).toBeUndefined()
  })
})

describe('nextCupDayStart', () => {
  it('is the next UK midnight, in winter and in summer', () => {
    // 11 December, 17:43 GMT: the ties come back at 00:00 GMT on the 12th.
    expect(nextCupDayStart(Date.UTC(2026, 11, 11, 17, 43), config)).toBe(Date.UTC(2026, 11, 12, 0, 0))
    // 1 July, 23:30 BST (22:30 UTC): back at 00:00 BST on the 2nd, which is 23:00 UTC on the 1st.
    expect(nextCupDayStart(Date.UTC(2026, 6, 1, 22, 30), config)).toBe(Date.UTC(2026, 6, 1, 23, 0))
  })

  it('starts a new cup day', () => {
    const now = Date.UTC(2026, 11, 11, 17, 43)
    const start = nextCupDayStart(now, config)
    expect(cupDay(start, config)).toBe(cupDay(now, config) + 1)
    expect(cupDay(start - 1, config)).toBe(cupDay(now, config))
  })
})
