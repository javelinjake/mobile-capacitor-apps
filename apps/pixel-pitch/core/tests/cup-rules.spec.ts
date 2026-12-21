import type { ClubState, CupRule, FlowContext, OwnedCard, RulePlayer } from '../src'
import { describe, expect, it } from 'vitest'
import { allComersReward, allComersRule, allComersWeek, cardRating, claimAllComers, crewWeek, crewWeekStart, DEFAULT_CONFIG, enterAllComers, expireAllComers, FOOTBALLERS, isGameRuleError, madeUpSide, newClubState, newLeagueState, newRun, playAllComersTie, ruleAutoPick, rulePlayers, ruleProblems, sellCard, sellCards, setAllComersLineup, withTeams } from '../src'

const config = DEFAULT_CONFIG
const catalogue = withTeams(FOOTBALLERS, config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const MONDAY = crewWeekStart(crewWeek(Date.UTC(2026, 10, 11, 12), config) + 1, config) + 12 * HOUR
const WEEK = crewWeek(MONDAY, config)
const rule = (id: string) => config.cups.allComers.rules.find(entry => entry.id === id)!

/** A squad of 40 footballers taken team by team, so it has whole album teams (and nations), one card each. */
const cards: OwnedCard[] = [...catalogue].filter(player => player.team).sort((a, b) => a.team!.localeCompare(b.team!) || a.id.localeCompare(b.id)).slice(0, 40).map((player, index) => ({ id: `c${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : `other: ${String(error)}`
  }
}
function context(overrides: Partial<ClubState> = {}, now = MONDAY): FlowContext {
  const state = newClubState(MONDAY - 10 * DAY, config)
  return { state: { ...state, coins: 100_000, league: { ...newLeagueState(MONDAY - 10 * DAY, config), tier: 3 }, ...overrides }, cards, catalogue, players, config, clubId: 'club-a', now }
}
const p = (rating: number, extra: Partial<RulePlayer> = {}): RulePlayer => ({ name: `P${rating}`, rating, nation: 0, team: 't1', rarity: 'pro', ...extra })

describe('the rules', () => {
  it('checks every rule in words a player can read', () => {
    expect(ruleProblems([p(80), p(85), p(70), p(60), p(84)], rule('under-85'))).toEqual([])
    expect(ruleProblems([p(80), p(86), p(70), p(60), p(84)], rule('under-85'))).toEqual(['P86 is rated 86, over 85.'])
    expect(ruleProblems([p(80), null, p(70), p(60), p(84)], rule('under-85'))).toEqual(['Pick all 5 players.'])
    expect(ruleProblems([p(80), p(81, { nation: 2 }), p(70), p(60), p(84)], rule('one-nation'))).toEqual(['All five must be from the same nation.'])
    expect(ruleProblems([p(80), p(81, { team: 't2' }), p(70), p(60), p(84)], rule('album-team'))).toEqual(['All five must be from the same album team.'])
    expect(ruleProblems([p(80, { rarity: 'legend' }), p(81), p(70), p(60), p(84)], rule('no-legends'))).toEqual(['P80 is too rare for No Legends.'])
    expect(ruleProblems([p(80, { rarity: 'pro' }), p(81, { rarity: 'semipro' }), p(70, { rarity: 'grassroots' }), p(60), p(84)], rule('semipro'))).toHaveLength(3)
  })

  it('takes turns week by week', () => {
    const rules = config.cups.allComers.rules
    expect(rules.map((_, index) => allComersRule(WEEK + index, config).id).sort()).toEqual(rules.map(entry => entry.id).sort())
    expect(allComersRule(WEEK, config)).toEqual(allComersRule(WEEK + rules.length, config))
  })

  it('auto picks five who meet each rule, the strongest it can', () => {
    for (const entry of config.cups.allComers.rules) {
      const picked = ruleAutoPick('2-2', cards, players, entry, config)
      if (picked.every(id => id !== null))
        expect(ruleProblems(rulePlayers(picked, cards, players, config), entry)).toEqual([])
    }
    const under70 = ruleAutoPick('2-2', cards, players, rule('under-70'), config)
    const best70 = cards.map(card => cardRating(card, players(card.playerId)!, config)).filter(rating => rating <= 70).sort((a, b) => b - a)[0]
    expect(rulePlayers(under70, cards, players, config).some(player => player?.rating === best70)).toBe(true)
  })

  it('picks fewer than five when the squad cannot meet a rule', () => {
    const impossible: CupRule = { id: 'x', name: 'X', text: 'X', maxRating: 1 }
    expect(ruleAutoPick('2-2', cards, players, impossible, config)).toEqual([null, null, null, null, null])
  })
})

describe('entering and the cup line-up', () => {
  it('opens at Park League 1, charges the fee once, and picks a line-up inside the rule', () => {
    expect(code(() => enterAllComers(context({ league: { ...newLeagueState(MONDAY, config), tier: 2 } })))).toBe('cup-locked')
    expect(code(() => enterAllComers(context({ coins: 10 })))).toBe('coins')
    const entered = enterAllComers(context())
    expect(entered.state.coins).toBe(100_000 - config.cups.allComers.fee)
    expect(entered.ledger).toEqual([{ currency: 'coins', amount: -config.cups.allComers.fee, reason: 'all-comers', ref: `week ${WEEK}` }])
    expect(entered.state.allComers?.week).toBe(WEEK)
    expect(ruleProblems(rulePlayers(entered.state.allComers!.lineup, cards, players, config), allComersRule(WEEK, config))).toEqual([])
    // The league line-up is untouched, and entering again is refused.
    expect(entered.state.lineup).toEqual(context().state.lineup)
    expect(code(() => enterAllComers(context(entered.state)))).toBe('cup-entered')
  })

  it('only saves a cup line-up that meets the rule', () => {
    const entered = enterAllComers(context()).state
    const lineup = entered.allComers!.lineup
    expect(code(() => setAllComersLineup(context(entered), '2-2', [...lineup].reverse()))).toBe('accepted')
    expect(code(() => setAllComersLineup(context(entered), '2-2', [lineup[0], lineup[0], lineup[2], lineup[3], lineup[4]]))).toBe('duplicate')
    expect(code(() => setAllComersLineup(context(entered), '2-2', [lineup[0], null, lineup[2], lineup[3], lineup[4]]))).toBe('cup-rule')
    expect(code(() => setAllComersLineup(context(), '2-2', lineup))).toBe('cup-not-entered')
  })

  it('will not sell a player in the cup line-up, until the week is over', () => {
    const entered = enterAllComers(context()).state
    const cupCard = entered.allComers!.lineup.find(id => id && !entered.lineup.includes(id))
    if (!cupCard)
      return
    expect(code(() => sellCard(entered, cards, cupCard, players, config))).toBe('in-cup')
    expect(code(() => sellCards(entered, cards, [cupCard], players, config))).toBe('in-cup')
    const nextWeek = expireAllComers(entered, MONDAY + 7 * DAY, config)
    expect(nextWeek.allComers).toBeNull()
    expect(code(() => sellCard(nextWeek, cards, cupCard, players, config))).toBe('accepted')
  })
})

describe('playing a run', () => {
  const side = (round: number) => madeUpSide(WEEK, 'club-a', round, 75, config)
  /** An entered club, as the play step sees it: its cup line-up and squad. */
  const cup = () => context(enterAllComers(context()).state)

  it('meets made-up sides near the club\'s strength, the same each time', () => {
    const sides = Array.from({ length: 20 }, (_, index) => side(index + 1))
    expect(sides.every(entry => Math.abs(entry.rating - 75) <= config.cups.allComers.fieldSpread)).toBe(true)
    expect(side(3)).toEqual(madeUpSide(WEEK, 'club-a', 3, 75, config))
  })

  it('plays two ties a day, until three defeats or seven wins', () => {
    let run = newRun(WEEK)
    let at = MONDAY
    for (let tie = 0; tie < 20 && run.wins < 7 && run.losses < 3; tie++) {
      if (tie > 0 && tie % 2 === 0)
        at += DAY
      run = playAllComersTie({ run, cup: cup(), opponent: side(run.ties.length + 1), seed: `s${tie}`, now: at }).run
    }
    expect(run.wins === 7 || run.losses === 3).toBe(true)
    expect(code(() => playAllComersTie({ run, cup: cup(), opponent: side(99), seed: 'x', now: at + DAY }))).toBe('cup-done')
    const two = [1, 2].reduce(current => playAllComersTie({ run: current, cup: cup(), opponent: side(1), seed: `${current.ties.length}`, now: MONDAY }).run, newRun(WEEK))
    expect(code(() => playAllComersTie({ run: two, cup: cup(), opponent: side(3), seed: 'x', now: MONDAY + HOUR }))).toBe('cup-today')
  })

  it('checks the week\'s rule again at every tie: a card trained over the cap since the line-up was saved cannot play', () => {
    // A week with a rating cap, and a cup line-up that met it when it was saved.
    const capped = config.cups.allComers.rules.findIndex(entry => entry.maxRating !== undefined)
    const week = WEEK + ((capped - (WEEK % config.cups.allComers.rules.length)) + config.cups.allComers.rules.length) % config.cups.allComers.rules.length
    const at = crewWeekStart(week, config) + 12 * HOUR
    const entered = enterAllComers(context({}, at)).state
    const { maxRating } = allComersRule(week, config)
    expect(code(() => playAllComersTie({ run: newRun(week), cup: context(entered, at), opponent: side(1), seed: 'ok', now: at }))).toBe('accepted')
    // Trained since: the same card, rated over the cap.
    const best = entered.allComers!.lineup[0]!
    const trained = cards.map(card => (card.id === best ? { ...card, stars: 5, trained: 40 } : card))
    expect(cardRating(trained.find(card => card.id === best)!, players(trained.find(card => card.id === best)!.playerId)!, config)).toBeGreaterThan(maxRating!)
    const after = { ...context(entered, at), cards: trained }
    expect(code(() => playAllComersTie({ run: newRun(week), cup: after, opponent: side(1), seed: 'ok', now: at }))).toBe('cup-rule')
  })

  it('pays by wins, once, when the run is over or the week has gone', () => {
    const run = { ...newRun(WEEK), wins: 4, losses: 1 }
    expect(code(() => claimAllComers(context(), run))).toBe('cup-playing')
    const paid = claimAllComers(context({}, MONDAY + 7 * DAY), run)
    expect(paid.extra!.rewards).toEqual(allComersReward(4, config))
    expect(code(() => claimAllComers(context({}, MONDAY + 7 * DAY), { ...run, claimed: true }))).toBe('claimed')
    expect(claimAllComers(context(), { ...run, losses: 3 }).extra!.rewards).toEqual(allComersReward(4, config))
    expect(allComersWeek(MONDAY, config)).toBe(WEEK)
  })
})
