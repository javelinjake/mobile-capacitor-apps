import type { AnyTaps, ClubState, FixtureResult, FlowContext, MatchEvent } from '../src'
import { describe, expect, it } from 'vitest'
import { applyAdReward, CHANCE_CABINET, chanceFor, chanceOutcome, changeFixture, claimAccountBonus, DEFAULT_CONFIG, difficultyAt, dribbleRun, earnsBigChance, finishChance, finishPlay, foundClub, generateCatalogue, isGameRuleError, minigamesAt, newClubState, perfectTaps, playConfig, prestigeLevel, scoreDribble, scoreKick, scorePenalties, skipChance, startChance, startPlay, takeMoments, upgradeState, withPrestige } from '../src'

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
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
}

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

describe('banking Big Chances', () => {
  it('banks a draw and a one-goal loss from a missed match, but not a win or a heavier loss', () => {
    expect(earnsBigChance(fixture(0, 1, 1))).toBe(true)
    expect(earnsBigChance(fixture(0, 1, 2))).toBe(true)
    expect(earnsBigChance(fixture(0, 2, 1))).toBe(false)
    expect(earnsBigChance(fixture(0, 0, 2))).toBe(false)
    const { state, banked } = takeMoments(newClubState(T0, config), [fixture(0, 1, 1), fixture(1, 2, 0), fixture(2, 0, 1), fixture(3, 0, 3)], 'club-1', config, T0)
    expect(banked).toBe(2)
    expect(state.chances.map(chance => chance.fixtureNo)).toEqual([0, 2])
    expect(state.live).toBeNull()
  })

  it('offers a save only where there is a goal against to keep out', () => {
    for (let no = 0; no < 40; no++)
      expect(chanceFor(fixture(no, 0, 0), 'club-1', config, false, T0).kind).not.toBe('save')
    const kinds = new Set(Array.from({ length: 40 }, (_, no) => chanceFor(fixture(no, 0, 1), 'club-1', config, false, T0).kind))
    expect(kinds).toEqual(new Set(['penalty', 'freekick', 'dribble', 'save']))
  })

  it('takes the attacking moments in turn: never the same two matches running, each within three, a save at most every other match', () => {
    for (const club of ['club-1', 'club-2', 'club-3']) {
      // No goal against: only the attacking kinds, in a club's own order, round and round.
      const plain = Array.from({ length: 30 }, (_, no) => chanceFor(fixture(no, 0, 0), club, config, false, T0).kind)
      for (let no = 1; no < plain.length; no++)
        expect(plain[no]).not.toBe(plain[no - 1])
      for (let no = 2; no < plain.length; no++)
        expect(new Set(plain.slice(no - 2, no + 1))).toEqual(new Set(['penalty', 'freekick', 'dribble']))
      // With a goal against every match: saves come in, never two running, and the others still never repeat.
      const losing = Array.from({ length: 30 }, (_, no) => chanceFor(fixture(no, 0, 1), club, config, false, T0).kind)
      for (let no = 1; no < losing.length; no++) {
        expect(losing[no]).not.toBe(losing[no - 1])
        if (losing[no] === 'save')
          expect(losing[no - 1]).not.toBe('save')
      }
      expect(losing).toContain('save')
    }
  })

  it('holds five; the newest replaces the oldest', () => {
    const draws = Array.from({ length: 7 }, (_, no) => fixture(no, 0, 0))
    const { state } = takeMoments(newClubState(T0, config), draws, 'club-1', config, T0)
    expect(state.chances.map(chance => chance.fixtureNo)).toEqual([2, 3, 4, 5, 6])
  })

  it('gives a match the player was there for a live moment instead, whatever the score, never both', () => {
    const watched = fixture(4, 3, 0, T0 - 2 * MINUTE)
    const { state, banked } = takeMoments(newClubState(T0, config), [fixture(3, 1, 1), watched], 'club-1', config, T0)
    expect(banked).toBe(1)
    expect(state.live).toMatchObject({ fixtureNo: 4, live: true })
    expect(state.chances.map(chance => chance.fixtureNo)).toEqual([3])
    // A drawn match watched live is not banked as well.
    const level = takeMoments(newClubState(T0, config), [fixture(5, 1, 1, T0 - MINUTE)], 'club-1', config, T0).state
    expect(level.chances).toEqual([])
    expect(level.live?.fixtureNo).toBe(5)
  })

  it('lets a live moment run out', () => {
    const state = takeMoments(newClubState(T0, config), [fixture(4, 0, 0, T0 - MINUTE)], 'club-1', config, T0).state
    expect(takeMoments(state, [], 'club-1', config, T0 + HOUR).state.live).toBeNull()
    expect(code(() => startChance(context(state, T0 + HOUR), 4))).toBe('expired')
  })
})

describe('playing a Big Chance', () => {
  it('turns a draw into a win: two more points and 200 more coins', () => {
    const state = holding(fixture(0, 1, 1))
    const result = play(state, 0, true)
    expect(result.extra).toMatchObject({ scored: true, before: 'draw', after: 'win', points: 2, coins: 200 })
    expect(result.state.league.points).toBe(state.league.points + 2)
    expect(result.state.coins).toBe(state.coins + 200)
    expect(result.ledger).toEqual([{ currency: 'coins', amount: 200, reason: 'big-chance', ref: 'fixture 0' }])
    expect(result.extra!.change).toMatchObject({ no: 0, result: 'win', points: 3, coins: 600 })
  })

  it('pays a Prestige club\'s coins with its bonus, as the match did, and the stored match says so', () => {
    const tier = 10
    expect(prestigeLevel(tier)).toBeGreaterThan(0)
    const match = { ...fixture(0, 1, 1, T0 - HOUR, tier), coins: withPrestige(400, tier, config) }
    const state = holding(match, club => ({ ...club, league: { ...club.league, tier } }))
    const result = play(state, 0, true)
    const coins = withPrestige(600, tier, config) - withPrestige(400, tier, config)
    expect(coins).toBeGreaterThan(200)
    expect(result.extra).toMatchObject({ scored: true, after: 'win', coins })
    expect(result.state.coins).toBe(state.coins + coins)
    expect(result.extra!.change).toMatchObject({ result: 'win', coins: withPrestige(600, tier, config) })
    expect(chanceOutcome(state.chances[0], state, config).coins).toBe(coins)
  })

  it('turns a one-goal loss into a draw', () => {
    const result = play(holding(fixture(0, 1, 2)), 0, true)
    expect(result.extra).toMatchObject({ before: 'loss', after: 'draw', points: 1, coins: 150 })
  })

  it('plays a run at the defence as a short dribble: past every defender is the goal, a tackle is a miss', () => {
    const no = Array.from({ length: 6 }, (_, at) => at).find(at => chanceFor(fixture(at, 1, 1), 'club-1', config, false, T0).kind === 'dribble')!
    const state = holding(fixture(no, 1, 1))
    expect(state.chances[0].kind).toBe('dribble')
    const started = startChance(context(state), no).state
    expect(started.ticket?.cabinet).toBe('dribble')
    // A few defenders, not the arcade's long run.
    expect(dribbleRun(started.ticket!.seed, playConfig(config, started.ticket)).length).toBe(config.moments.dribbleDefenders)
    const scored = play(state, no, true)
    expect(scored.extra).toMatchObject({ kind: 'dribble', scored: true, before: 'draw', after: 'win' })
    expect(scored.extra?.change?.kind).toBe('dribble')
    expect(play(state, no, false).extra).toMatchObject({ kind: 'dribble', scored: false, after: 'draw' })
  })

  it('costs nothing when missed, and the result stands', () => {
    const state = holding(fixture(0, 1, 1))
    const result = play(state, 0, false)
    expect(result.extra).toMatchObject({ scored: false, after: 'draw', points: 0, coins: 0, change: null })
    expect(result.state.league.points).toBe(state.league.points)
    expect(result.state.coins).toBe(state.coins)
  })

  it('can be taken once more after a miss, by an ad, and not again after a second miss', () => {
    const state = { ...holding(fixture(0, 1, 1)), league: { ...holding(fixture(0, 1, 1)).league, fixtureNo: 2 } }
    const missed = play(state, 0, false).state
    expect(missed.ads.missedChance).toMatchObject({ chance: { fixtureNo: 0 }, at: T0 + MINUTE })
    const back = applyAdReward(context(missed, T0 + 2 * MINUTE), 'chance').state
    expect(back.chances[0]).toMatchObject({ fixtureNo: 0, retried: true, live: false })
    expect(back.ads.missedChance).toBeNull()
    // Missed again: this time it is gone for good.
    const again = play(back, 0, false).state
    expect(again.ads.missedChance).toBeNull()
  })

  it('is not offered again when its goal would not change the result', () => {
    // A live moment can come in any match. Already won, or lost by two: one more goal (or one fewer against) leaves
    // the result where it is, so an ad for another go would buy nothing.
    const base = { ...holding(fixture(0, 1, 1)), league: { ...holding(fixture(0, 1, 1)).league, fixtureNo: 2 } }
    for (const [goalsFor, goalsAgainst, result] of [[3, 0, 'win'], [0, 3, 'loss']] as const) {
      const state = { ...base, chances: [{ ...base.chances[0], goalsFor, goalsAgainst, result }] }
      expect(play(state, 0, false).state.ads.missedChance).toBeNull()
    }
  })

  it('keeps the chance taken again when the bank is full, and lets the oldest other one go', () => {
    const state = { ...holding(fixture(0, 1, 1)), league: { ...holding(fixture(0, 1, 1)).league, fixtureNo: 9 } }
    const missed = play(state, 0, false).state
    const full = { ...missed, chances: Array.from({ length: config.moments.bank }, (_, at) => ({ ...state.chances[0], fixtureNo: at + 1 })) }
    const back = applyAdReward(context(full, T0 + 2 * MINUTE), 'chance').state
    expect(back.chances).toHaveLength(config.moments.bank)
    expect(back.chances[0]).toMatchObject({ fixtureNo: 0, retried: true })
    expect(back.chances.map(chance => chance.fixtureNo).slice(1)).toEqual([2, 3, 4, 5])
  })

  it('has one attempt: it leaves the bank when started', () => {
    const state = holding(fixture(0, 1, 1))
    const started = startChance(context(state), 0).state
    expect(started.chances).toEqual([])
    expect(started.ticket).toMatchObject({ kind: 'chance', cabinet: CHANCE_CABINET[state.chances[0].kind] })
    expect(code(() => startChance(context(started), 0))).toBe('no-chance')
  })

  it('pays coins only once the club has left that league', () => {
    const state = holding(fixture(0, 1, 1, T0 - HOUR, 1), club => club)
    const moved = { ...state, league: { ...state.league, tier: 2, points: 0 } }
    const result = play(moved, 0, true)
    expect(result.extra).toMatchObject({ scored: true, points: 0, coins: 200 })
    expect(result.state.league.points).toBe(0)
  })

  it('promotes there and then when its points reach the gate', () => {
    const state = holding(fixture(0, 1, 1), club => ({ ...club, league: { ...club.league, points: 49, fixtureNo: 12 } }))
    const result = play(state, 0, true)
    expect(result.extra!.promotedTo).toBe(2)
    expect(result.state.league).toMatchObject({ tier: 2, points: 0, tierStartNo: 12 })
    // Going up this way pays what going up after a match does: the trophy, the gems and the Star pack.
    expect(result.extra!.rewards).toEqual(expect.arrayContaining(config.league.promotionRewards))
    expect(result.state.starPacks).toBe(state.starPacks + 1)
    expect(result.state.idle.gems).toBeGreaterThanOrEqual(state.idle.gems + 50)
    expect(result.ledger).toContainEqual({ currency: 'gems', amount: 50, reason: 'promotion', ref: '2' })
    expect(result.state.trophies.at(-1)).toMatchObject({ tier: 2 })
  })

  it('survives the club being loaded again between start and finish', () => {
    const started = startChance(context(holding(fixture(0, 1, 1))), 0).state
    expect(upgradeState(started, config).ticket).toEqual(started.ticket)
  })

  it('can be let go, which counts as a miss', () => {
    const state = holding(fixture(0, 1, 1))
    const skipped = skipChance(context(state), 0).state
    expect(skipped.chances).toEqual([])
    expect(skipped.league).toEqual(state.league)
  })

  it('is refused for a match it was not offered for', () => {
    expect(code(() => startChance(context(holding(fixture(0, 1, 1))), 9))).toBe('no-chance')
  })
})

describe('the first match\'s penalty', () => {
  const players = (id: string) => byId.get(id)
  const club = foundClub({ clubId: 'club-1', now: T0, config, catalogue, players })
  const start = club.state

  it('wins the first match when scored, for the coins a win pays and nothing in the league table', () => {
    const scored = play(start, -1, true)
    expect(scored.extra).toMatchObject({ scored: true, before: 'draw', after: 'win', points: 0, coins: config.league.winCoins - config.league.drawCoins, again: false })
    expect(scored.extra!.change).toMatchObject({ no: -1, result: 'win', points: 0 })
    expect(scored.state.league).toEqual(start.league)
    expect(scored.state.coins).toBe(start.coins + config.league.winCoins - config.league.drawCoins)
  })

  it('comes back once, free, after a first miss; a second miss leaves the draw and offers no ad', () => {
    const first = play(start, -1, false)
    expect(first.extra).toMatchObject({ scored: false, again: true })
    expect(first.state.live).toMatchObject({ fixtureNo: -1, retried: true })
    expect(first.state.ads.missedChance).toBeNull()
    const second = play(first.state, -1, false)
    expect(second.extra).toMatchObject({ scored: false, again: false, after: 'draw' })
    expect(second.state.live).toBeNull()
    expect(second.state.ads.missedChance).toBeNull()
    expect(play(first.state, -1, true).extra).toMatchObject({ scored: true, after: 'win' })
  })
})

describe('the welcome gift for saving the club', () => {
  it('pays the config\'s rewards once', () => {
    const before = newClubState(T0, config)
    const claimed = claimAccountBonus(context(before))
    expect(claimed.extra!.rewards).toEqual(config.onboarding.accountBonus)
    expect(claimed.state.accountBonusClaimed).toBe(true)
    expect(claimed.state.idle.gems).toBe(before.idle.gems + 100)
    expect(claimed.state.starPacks).toBe(before.starPacks + 1)
    expect(code(() => claimAccountBonus(context(claimed.state)))).toBe('account-bonus-claimed')
    // A club saved before the gift existed has not had it.
    const { accountBonusClaimed: _gone, ...older } = before
    expect(upgradeState(older as never, config).accountBonusClaimed).toBe(false)
  })
})

describe('the stored match', () => {
  it('gains the goal at the moment\'s minute, told as a penalty or free kick', () => {
    const match = fixture(0, 1, 1)
    const changed = changeFixture(match, { no: 0, kind: 'penalty', minute: 30, goalsFor: 2, goalsAgainst: 1, result: 'win', points: 3, coins: 600, promotedTo: null })
    expect(changed).toMatchObject({ goalsFor: 2, goalsAgainst: 1, result: 'win', points: 3, coins: 600 })
    expect(changed.events.filter(event => event.side === 'for' && event.kind === 'goal')).toHaveLength(2)
    expect(changed.events.find(event => event.chance)).toMatchObject({ minute: 30, kind: 'goal', chance: 'penalty' })
  })

  it('turns the deciding goal into a save', () => {
    const match = fixture(0, 1, 2)
    const decider = match.events.filter(event => event.side === 'against').at(-1)!
    const changed = changeFixture(match, { no: 0, kind: 'save', minute: decider.minute, goalsFor: 1, goalsAgainst: 1, result: 'draw', points: 1, coins: 400, promotedTo: null })
    expect(changed.events.filter(event => event.side === 'against' && event.kind === 'goal')).toHaveLength(1)
    expect(changed.events.find(event => event.chance)).toMatchObject({ minute: decider.minute, kind: 'save', chance: 'save' })
  })
})

describe('difficulty by league', () => {
  it('is as written in League 5 and quicker each league after, up to the cap', () => {
    expect(difficultyAt(config.minigames, 1)).toBe(0)
    expect(difficultyAt(config.minigames, 3)).toBeCloseTo(0.16)
    expect(difficultyAt(config.minigames, 50)).toBe(config.minigames.difficulty.max)
    const third = minigamesAt(config.minigames, 3)
    expect(third.kick.maxSpeed).toBeCloseTo(config.minigames.kick.maxSpeed * 1.16)
    expect(third.keeper.lastWindowMs).toBeCloseTo(config.minigames.keeper.lastWindowMs / 1.16)
    expect(third.pens.keeperLegMinMs).toBeLessThan(config.minigames.pens.keeperLegMinMs)
  })

  it('makes a match moment one round of its game', () => {
    const tuned = playConfig(config, { kind: 'chance', tier: 1 }).minigames
    expect([tuned.kick.rounds, tuned.pens.rounds, tuned.keeper.shots]).toEqual([1, 1, 1])
  })

  it('stamps an arcade play with the club\'s league and scores it at that league\'s pace', () => {
    const state: ClubState = { ...newClubState(T0, config), league: { ...newClubState(T0, config).league, tier: 4 } }
    const started = startPlay(context(state), 'kick', false).state
    expect(started.ticket?.tier).toBe(4)
    const taps = perfectTaps('kick', started.ticket!.seed, playConfig(config, started.ticket))
    const result = finishPlay(context(started, T0 + MINUTE), 'kick', taps as number[])
    expect(result.extra!.score).toBe(result.extra!.max)
  })
})
