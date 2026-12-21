import type { ClubState, FlowContext, GameConfig, GauntletLadderId, GauntletRun, OwnedCard } from '../src'
import { describe, expect, it } from 'vitest'
import { albumSets, buildGround, checkGauntletOneAtATime, crewWeek, crewWeekStart, DEFAULT_CONFIG, finishGauntletMatch, FOOTBALLERS, gauntletAutoPick, gauntletBest, gauntletLadderStatus, gauntletMatchId, gauntletMomentAt, gauntletMomentConfig, gauntletOpen, gauntletOpponent, gauntletReward, gauntletSide, gauntletStartRung, gauntletStuck, gauntletTheme, gauntletWeek, isGameRuleError, kickOffGauntlet, NATIONS, newClubState, newLeagueState, nextCupWeekStart, normaliseGauntletRun, openBuildings, perfectTaps, startGauntletWeek, withTeams } from '../src'

const config: GameConfig = { ...DEFAULT_CONFIG, gauntlet: { ...DEFAULT_CONFIG.gauntlet, enabled: true } }
/** The switch off, as a live config can set it. */
const off: GameConfig = { ...DEFAULT_CONFIG, gauntlet: { ...DEFAULT_CONFIG.gauntlet, enabled: false } }
const catalogue = withTeams(FOOTBALLERS, config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const MONDAY = crewWeekStart(crewWeek(Date.UTC(2026, 10, 11, 12), config) + 1, config) + 12 * HOUR
const WEEK = gauntletWeek(MONDAY, config)
const MATCH = config.gauntlet.matchSeconds * 1000

/** Forty footballers taken album team by album team: whole teams, so whole nations too. One card each. */
const cards: OwnedCard[] = [...catalogue].filter(player => player.team).sort((a, b) => a.team!.localeCompare(b.team!) || a.id.localeCompare(b.id)).slice(0, 40).map((player, index) => ({ id: `c${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))

function context(overrides: Partial<ClubState> = {}, now = MONDAY, cfg = config): FlowContext {
  const state = newClubState(MONDAY - 10 * DAY, cfg)
  return { state: { ...state, coins: 100_000, league: { ...newLeagueState(MONDAY - 10 * DAY, cfg), tier: 5 }, ...overrides }, cards, catalogue, players, config: cfg, clubId: 'club-g', now }
}
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : `other: ${String(error)}`
  }
}
const newRun = (ladder: GauntletLadderId, rung = 1): GauntletRun => ({ week: WEEK, ladder, rung, start: 1, winless: 0, played: 0, clearedAt: null, match: null })
const coins = (rewards: ReturnType<typeof gauntletReward>) => rewards.filter(reward => reward.kind === 'coins').reduce((sum, reward) => sum + reward.amount, 0)

describe('the ladders', () => {
  it('make every rung a step stronger, with no top', () => {
    expect([1, 2, 11, 100].map(rung => gauntletOpponent(WEEK, 'mixed', rung, config).rating)).toEqual([40, 42, 60, 238])
    expect([1, 5].map(rung => gauntletOpponent(WEEK, 'nations', rung, config).rating)).toEqual([36, 48])
    expect(gauntletOpponent(WEEK, 'clubs', 3, config).rating).toBe(42)
  })

  it('give everyone the same opponent on a rung that week', () => {
    expect(gauntletOpponent(WEEK, 'mixed', 7, config)).toEqual(gauntletOpponent(WEEK, 'mixed', 7, config))
    expect(gauntletOpponent(WEEK, 'mixed', 7, config).lineup.players.every(player => player?.rating === 52)).toBe(true)
  })

  it('pay coins up to rung 20, and a chest with a pack every 10th rung for ever', () => {
    expect(gauntletReward(1, config)).toEqual([{ kind: 'coins', amount: 320 }])
    expect(gauntletReward(10, config)).toEqual([{ kind: 'coins', amount: 500 }, { kind: 'coins', amount: 2000 }, { kind: 'packs', amount: 1 }])
    expect(gauntletReward(20, config)).toEqual([{ kind: 'coins', amount: 700 }, { kind: 'coins', amount: 3000 }, { kind: 'packs', amount: 1 }])
    expect(gauntletReward(21, config)).toEqual([])
    expect(gauntletReward(30, config)).toEqual([{ kind: 'coins', amount: 4000 }, { kind: 'packs', amount: 1 }])
    expect(gauntletReward(35, config)).toEqual([])
    // The spec's table: twenty rungs in a week.
    expect(Array.from({ length: 20 }, (_, index) => coins(gauntletReward(index + 1, config))).reduce((sum, value) => sum + value, 0)).toBe(15_200)
  })

  it('take turns with themes whose nation and album team exist', () => {
    const teams = new Set(albumSets(catalogue, config).map(set => set.id))
    expect(config.gauntlet.themes.every(theme => teams.has(theme.team))).toBe(true)
    expect(gauntletTheme(WEEK + 1, config).id).not.toBe(gauntletTheme(WEEK, config).id)
    expect(gauntletTheme(WEEK + config.gauntlet.themes.length, config)).toEqual(gauntletTheme(WEEK, config))
  })

  it('turn over on Monday at UK midnight, winter and summer', () => {
    // Thursday 10 December 2026 (GMT): the next Monday, 14 December, 00:00 UTC.
    expect(new Date(nextCupWeekStart(Date.UTC(2026, 11, 10, 15), config)).toISOString()).toBe('2026-12-14T00:00:00.000Z')
    // Wednesday 1 July 2026 (BST): Monday 6 July 00:00 BST is Sunday 23:00 UTC.
    expect(new Date(nextCupWeekStart(Date.UTC(2026, 6, 1, 15), config)).toISOString()).toBe('2026-07-05T23:00:00.000Z')
    const sunday = nextCupWeekStart(MONDAY, config) - 60_000
    expect(gauntletWeek(sunday, config)).toBe(WEEK)
    expect(gauntletWeek(sunday + 120_000, config)).toBe(WEEK + 1)
  })

  it('stay shut while switched off, and before the open tier', () => {
    expect(gauntletOpen(5, off)).toBe(false)
    expect(gauntletOpen(1, config)).toBe(false)
    expect(gauntletOpen(2, config)).toBe(true)
    expect(code(() => startGauntletWeek(context({}, MONDAY, off), 'mixed', 0))).toBe('gauntlet-locked')
  })
})

describe('line-ups', () => {
  it('follow the ladder: one nation, or one album team', () => {
    const ctx = context()
    const mixed = gauntletAutoPick('2-2', ctx, 'mixed')
    expect(mixed.every(id => id !== null)).toBe(true)
    expect(code(() => gauntletSide(ctx, 'mixed', WEEK, '2-2', mixed))).toBe('accepted')

    const nation = gauntletAutoPick('2-2', ctx, 'nations')
    expect(code(() => gauntletSide(ctx, 'nations', WEEK, '2-2', nation))).toBe('accepted')
    const team = gauntletAutoPick('2-2', ctx, 'clubs')
    expect(code(() => gauntletSide(ctx, 'clubs', WEEK, '2-2', team))).toBe('accepted')

    // Two nations in a Nations line-up: refused, as the server will.
    const nationOf = (id: string | null) => players(cards.find(card => card.id === id)!.playerId)!.nation
    const foreigner = catalogue.find(player => player.nation !== nationOf(nation[0]))!
    const withForeigner = { ...ctx, cards: [...cards, { id: 'x1', playerId: foreigner.id, stars: 1, trained: 0, copies: 0 }] }
    expect(code(() => gauntletSide(withForeigner, 'nations', WEEK, '2-2', ['x1', ...nation.slice(1)]))).toBe('gauntlet-rule')
    expect(code(() => gauntletSide(ctx, 'mixed', WEEK, '2-2', [nation[0], nation[0], null, null, null]))).toBe('duplicate')
  })

  it('pick from the nation or album team the player chose', () => {
    const ctx = context()
    const nations = new Set(cards.map(card => players(card.playerId)!.nation))
    for (const nation of nations) {
      const picked = gauntletAutoPick('2-2', ctx, 'nations', String(nation))
      if (picked.every(id => id !== null))
        expect(picked.every(id => players(cards.find(card => card.id === id)!.playerId)!.nation === nation)).toBe(true)
    }
  })

  it('open Nations and Clubs only with a legal five, and say how close a squad is', () => {
    expect(gauntletLadderStatus('clubs', context()).open).toBe(true)
    const few = { ...context(), cards: cards.slice(0, 4) }
    expect(gauntletLadderStatus('clubs', few)).toEqual({ open: false, closest: { name: expect.any(String), have: 4, need: 5 } })
  })

  it('add the Tactics Room in the Gauntlet only, level by level', () => {
    const lineup = gauntletAutoPick('2-2', context(), 'mixed')
    const at = (level: number) => gauntletSide(context({ grounds: { ...newClubState(MONDAY, config).grounds, levels: { tactics: level } } }), 'mixed', WEEK, '2-2', lineup)
    expect([0, 1, 10].map(level => at(level).boost)).toEqual([0, 0.02, 0.2])
    expect(at(10).strength).toBeGreaterThan(at(0).strength)
  })

  it('add the theme to a line-up from the week\'s nation, on the Nations ladder only', () => {
    const theme = gauntletTheme(WEEK, config)
    const nation = NATIONS.indexOf(theme.nation)
    const squad = catalogue.filter(player => player.nation === nation).slice(0, 10).map((player, index) => ({ id: `t${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))
    const ctx = { ...context(), cards: squad }
    const featured = gauntletAutoPick('2-2', ctx, 'nations')
    expect(gauntletSide(ctx, 'nations', WEEK, '2-2', featured).boost).toBeCloseTo(config.gauntlet.themeBoost)
    expect(gauntletSide(ctx, 'mixed', WEEK, '2-2', featured).boost).toBe(0)
    // Another week's theme is another nation's: no boost.
    const otherWeek = Array.from({ length: 8 }, (_, step) => WEEK + step + 1).find(week => gauntletTheme(week, config).nation !== theme.nation)!
    expect(gauntletSide(ctx, 'nations', otherWeek, '2-2', featured).boost).toBe(0)
  })

  it('pick the best team against the rung', () => {
    const best = gauntletBest(context(), 'mixed', WEEK, gauntletOpponent(WEEK, 'mixed', 1, config))
    expect(best?.lineup.every(id => id !== null)).toBe(true)
    expect(best!.odds.win).toBeGreaterThan(0.5)
  })

  it('leave the Tactics Room off the grounds while the Gauntlet is off', () => {
    expect(openBuildings(off).map(building => building.id)).not.toContain('tactics')
    expect(openBuildings(config).map(building => building.id)).toContain('tactics')
    expect(code(() => buildGround(context({}, MONDAY, off), 'tactics'))).toBe('ground')
    expect(code(() => buildGround(context(), 'tactics'))).toBe('accepted')
  })
})

describe('playing a ladder', () => {
  const lineup = gauntletAutoPick('2-2', context(), 'mixed')

  it('plays a match for its length, then finishes it once', () => {
    const ctx = context()
    const kicked = kickOffGauntlet(ctx, newRun('mixed'), '2-2', lineup).extra!
    expect(kicked.match.endsAt - kicked.match.kickoffAt).toBe(MATCH)
    expect(code(() => kickOffGauntlet(ctx, kicked.run, '2-2', lineup))).toBe('gauntlet-playing')
    expect(code(() => finishGauntletMatch({ ...ctx, now: MONDAY + MATCH / 2 }, kicked.run, null))).toBe('too-fast')
    const done = finishGauntletMatch({ ...ctx, now: MONDAY + MATCH }, kicked.run, null).extra!
    expect(done.run.match).toBeNull()
    expect(done.run.played).toBe(1)
    expect(code(() => finishGauntletMatch({ ...ctx, now: MONDAY + MATCH }, done.run, null))).toBe('gauntlet-no-match')
  })

  it('climbs on a win and pays that rung, and stays on the rung otherwise', () => {
    let ctx = context()
    let run = newRun('mixed')
    const seen: Array<{ result: string, rung: number, cleared: number | null, coins: number }> = []
    for (let match = 0; match < 12; match++) {
      const kicked = kickOffGauntlet(ctx, run, '2-2', lineup)
      ctx = { ...ctx, state: kicked.state, now: ctx.now + MATCH }
      const done = finishGauntletMatch(ctx, kicked.extra!.run, null)
      seen.push({ result: done.extra!.result, rung: done.extra!.rung, cleared: done.extra!.cleared, coins: done.state.coins - ctx.state.coins })
      ctx = { ...ctx, state: done.state, now: ctx.now + 10_000 }
      run = done.extra!.run
    }
    for (const entry of seen) {
      expect(entry.cleared).toBe(entry.result === 'win' ? entry.rung : null)
      expect(entry.coins).toBe(entry.result === 'win' ? coins(gauntletReward(entry.rung, config)) : 0)
    }
    // Every rung is paid once: the rungs cleared never repeat.
    const cleared = seen.map(entry => entry.cleared).filter(value => value !== null)
    expect(new Set(cleared).size).toBe(cleared.length)
    expect(run.rung).toBe(1 + cleared.length)
  })

  it('adds the day\'s Gauntlet goal on the first kick-off, once, and counts each rung cleared towards it', () => {
    const before = context()
    expect(before.state.daily.goals.some(goal => goal.kind === 'gauntletRungs')).toBe(false)
    let ctx = before
    let run = newRun('mixed')
    let cleared = 0
    for (let match = 0; match < 6; match++) {
      const kicked = kickOffGauntlet(ctx, run, '2-2', lineup)
      expect(kicked.state.daily.goals.filter(goal => goal.kind === 'gauntletRungs')).toHaveLength(1)
      ctx = { ...ctx, state: kicked.state, now: ctx.now + MATCH }
      const done = finishGauntletMatch(ctx, kicked.extra!.run, null)
      cleared += done.extra!.cleared === null ? 0 : 1
      ctx = { ...ctx, state: done.state, now: ctx.now + 10_000 }
      run = done.extra!.run
    }
    const goal = ctx.state.daily.goals.find(entry => entry.kind === 'gauntletRungs')!
    expect(cleared).toBeGreaterThan(0)
    expect(goal.progress).toBe(Math.min(goal.target, cleared))
  })

  it('settles a match left in play at its base result before the next one', () => {
    const ctx = context()
    const kicked = kickOffGauntlet(ctx, newRun('mixed'), '2-2', lineup).extra!
    const next = kickOffGauntlet({ ...ctx, now: MONDAY + MATCH + 1 }, kicked.run, '2-2', lineup).extra!
    expect(next.settled?.scored).toBe(false)
    expect(next.settled?.goalsFor).toBe(kicked.match.goalsFor)
    expect(next.run.played).toBe(1)
  })

  it('adds a goal for a moment scored, replayed by the server', () => {
    const ctx = context()
    const kicked = kickOffGauntlet(ctx, newRun('mixed', 30), '2-2', lineup).extra!
    const { moment } = kicked.match
    expect(moment.difficulty).toBeCloseTo(0.6)
    const taps = perfectTaps(moment.cabinet, moment.seed, gauntletMomentConfig(moment, config))
    const done = finishGauntletMatch({ ...ctx, now: MONDAY + MATCH }, kicked.run, taps).extra!
    expect(done.scored).toBe(true)
    expect(done.goalsFor).toBe(kicked.match.goalsFor + 1)
    expect(code(() => finishGauntletMatch({ ...ctx, now: MONDAY + MATCH }, kicked.run, 'not taps'))).toBe('taps')
  })

  it('refuses a match from last week', () => {
    expect(code(() => kickOffGauntlet(context({}, MONDAY + 7 * DAY), newRun('mixed'), '2-2', lineup))).toBe('gauntlet-week')
  })

  it('stops auto-play after three matches without a win', () => {
    expect([0, 2, 3].map(count => gauntletStuck(count, config))).toEqual([false, false, true])
  })
})

describe('a match\'s own id', () => {
  const lineup = gauntletAutoPick('2-2', context(), 'mixed')

  it('is set at kick-off, with the week it kicked off in, and never reused on the run', () => {
    const ctx = context()
    const first = kickOffGauntlet(ctx, newRun('mixed'), '2-2', lineup).extra!
    expect(first.match).toMatchObject({ id: gauntletMatchId(WEEK, 'mixed', 0), week: WEEK })
    const second = kickOffGauntlet({ ...ctx, now: MONDAY + MATCH + 1 }, first.run, '2-2', lineup).extra!
    expect(second.match.id).toBe(gauntletMatchId(WEEK, 'mixed', 1))
    expect(second.settled?.matchId).toBe(first.match.id)
  })

  it('names the match a finish is for: a late finish for a settled match never settles the next one', () => {
    const ctx = context()
    const first = kickOffGauntlet(ctx, newRun('mixed'), '2-2', lineup).extra!
    const done = finishGauntletMatch({ ...ctx, now: MONDAY + MATCH }, first.run, null, first.match.id).extra!
    // The result is kept on the run, for an app whose answer was lost.
    expect(done.run.last).toMatchObject({ matchId: first.match.id, rung: done.rung, goalsFor: done.goalsFor, result: done.result })
    const second = kickOffGauntlet({ ...ctx, now: MONDAY + MATCH + 1000 }, done.run, '2-2', lineup).extra!
    const late = { ...ctx, now: MONDAY + 3 * MATCH }
    expect(code(() => finishGauntletMatch(late, second.run, null, first.match.id))).toBe('gauntlet-match-settled')
    expect(code(() => finishGauntletMatch(late, second.run, null, 'someone-else'))).toBe('gauntlet-no-match')
    expect(finishGauntletMatch(late, second.run, null, second.match.id).extra!.run.played).toBe(2)
  })

  it('gives a match saved before ids the id and week it would have had', () => {
    const kicked = kickOffGauntlet(context(), newRun('mixed'), '2-2', lineup).extra!
    const { id: _id, week: _week, ...old } = kicked.match
    const legacy = { ...kicked.run, match: old } as unknown as GauntletRun
    expect(normaliseGauntletRun(legacy).match).toMatchObject({ id: kicked.match.id, week: WEEK })
    expect(finishGauntletMatch({ ...context(), now: MONDAY + MATCH }, legacy, null, kicked.match.id).extra!.matchId).toBe(kicked.match.id)
  })

  it('brings the moment at its minute on the match\'s own clock', () => {
    const kicked = kickOffGauntlet(context(), newRun('mixed'), '2-2', lineup).extra!.match
    const at = gauntletMomentAt(kicked, config)
    expect(at).toBe(MONDAY + Math.round(MATCH * kicked.moment.minute / config.match.minutes))
    expect(at).toBeGreaterThan(kicked.kickoffAt)
    expect(at).toBeLessThan(kicked.endsAt)
  })

  it('plays one match at a time across every ladder, last week\'s included', () => {
    const kicked = kickOffGauntlet(context(), newRun('mixed'), '2-2', lineup).extra!.run
    expect(code(() => checkGauntletOneAtATime([kicked], 'nations', WEEK, MONDAY + 1000))).toBe('gauntlet-playing-elsewhere')
    // Its own run is the kick-off's to refuse; once its time is up, the others may start.
    expect(code(() => checkGauntletOneAtATime([kicked], 'mixed', WEEK, MONDAY + 1000))).toBe('accepted')
    expect(code(() => checkGauntletOneAtATime([kicked], 'nations', WEEK, MONDAY + MATCH))).toBe('accepted')
    // A match running over Monday midnight holds the new week's run on the same ladder.
    expect(code(() => checkGauntletOneAtATime([kicked], 'mixed', WEEK + 1, MONDAY + 1000))).toBe('gauntlet-playing-elsewhere')
  })
})

describe('a new week', () => {
  it('starts at rung 1, or half-way up last week\'s best with the rungs skipped paid at once', () => {
    expect([0, 1, 9, 30].map(best => gauntletStartRung(best, config))).toEqual([1, 1, 5, 16])
    const fresh = startGauntletWeek(context(), 'mixed', 0)
    expect(fresh.extra!.run).toMatchObject({ week: WEEK, rung: 1, start: 1 })
    expect(fresh.state.coins).toBe(100_000)

    const ahead = startGauntletWeek(context(), 'nations', 30)
    expect(ahead.extra!.run).toMatchObject({ rung: 16, start: 16 })
    const due = Array.from({ length: 15 }, (_, index) => coins(gauntletReward(index + 1, config))).reduce((sum, value) => sum + value, 0)
    expect(ahead.state.coins).toBe(100_000 + due)
    expect(ahead.extra!.rewards.filter(reward => reward.kind === 'packs')).toHaveLength(1)
    expect(ahead.state.pass.xp).toBe(context().state.pass.xp + 15 * config.pass.xp.gauntletRung)
  })
})
