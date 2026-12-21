import type { AnyTaps } from './arcade-taps'
import type { Cabinet, Chance, ChanceKind, ClubState, Ticket } from './club-state'
import type { GameConfig, Reward } from './config'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { FixtureResult } from './league'
import type { LiveMomentTrace } from './live-trace'
import type { MatchEvent, MatchResult } from './match'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { scorePlay } from './arcade-taps'
import { DEBUT_NO } from './club-state'
import { GameRuleError } from './errors'
import { checkTiming } from './flow-arcade'
import { amendLeague, coinsFor, pointsFor, withPrestige } from './league'
import { playedTrace, traceAction } from './live-trace'
import { playConfig } from './play-config'
import { addXp, recordProgress } from './progress'
import { applyPromotion } from './promotion'
import { playedValue } from './skills'

// Match moments. A league match the player missed can bank one Big Chance; a match they watch can offer one live
// moment. Either is one penalty, free kick or save, played with the arcade game for it and replayed by the server.
// Scoring moves the result up a step (a loss to a draw, a draw to a win) and pays the difference. Missing costs nothing.

const MINUTE = 60_000

/** The arcade game each moment is played with. */
export const CHANCE_CABINET: Record<ChanceKind, Cabinet> = { penalty: 'pens', freekick: 'kick', dribble: 'dribble', save: 'keeper' }

/** The moments that are a goal for us, taken in turn match by match. */
export const ATTACKING_CHANCES = ['penalty', 'freekick', 'dribble'] as const satisfies readonly ChanceKind[]

/** Whether a moment's play went in (or, for a save, was kept out). */
export function chanceScored(kind: ChanceKind, score: number, config: GameConfig): boolean {
  if (kind === 'freekick')
    return score >= config.moments.freeKickPoints
  // A run is a goal only past every defender: the last one is the keeper's last line.
  if (kind === 'dribble')
    return score >= config.moments.dribbleDefenders
  return score >= 1
}

/** A Big Chance is banked from a missed league match that ended level or one goal down. */
export function earnsBigChance(fixture: Pick<FixtureResult, 'result' | 'goalsFor' | 'goalsAgainst'>): boolean {
  return fixture.result === 'draw' || (fixture.result === 'loss' && fixture.goalsAgainst - fixture.goalsFor === 1)
}

/**
 * The moment a match offers: which kind, and when. The attacking kinds (penalty, free kick, a run at the defence) come
 * round in turn, in an order of the club's own, so two matches running never offer the same and each comes within
 * three. A save only where there is a goal against to keep out (the last one, the one that decided it), and only every
 * other match at most, so the turn of the others carries on around it. The same every time.
 */
export function chanceFor(fixture: FixtureResult, clubId: string | number, config: GameConfig, live: boolean, now: number): Chance {
  const rng = createRng(hashSeed(clubId, 'chance', fixture.no))
  const conceded = fixture.events.filter(event => event.side === 'against' && event.kind === 'goal')
  // A save is offered only where it can change something: in a one-goal loss for a Big Chance, any goal against live.
  const canSave = conceded.length > 0 && (live || fixture.result === 'loss')
  const order = createRng(hashSeed(clubId, 'chance-order')).shuffle(ATTACKING_CHANCES)
  const turn = ((fixture.no % order.length) + order.length) % order.length
  const saveMatch = ((fixture.no % 2) + 2) % 2 === hashSeed(clubId, 'save-turn') % 2
  const kind: ChanceKind = canSave && saveMatch && rng.next() < 0.5 ? 'save' : order[turn]
  const minute = kind === 'save' ? conceded[conceded.length - 1].minute : rng.int(5, config.match.minutes - 3)
  return {
    fixtureNo: fixture.no,
    kind,
    minute,
    tier: fixture.tier,
    live,
    expiresAt: live ? now + config.moments.liveOpenMinutes * MINUTE : null,
    goalsFor: fixture.goalsFor,
    goalsAgainst: fixture.goalsAgainst,
    result: fixture.result,
    rival: fixture.rival.index,
  }
}

/** The rival a chance's match was against. A chance saved before it kept the rival: the league plays them in turn. */
export const chanceRival = (chance: Chance, config: GameConfig) => chance.rival ?? chance.fixtureNo % (config.league.teams - 1)

/**
 * After a catch-up: a match the player was there for (kicked off at most `liveWindowMinutes` ago) offers a live
 * moment, whatever the score; a match they missed that ended level or a goal down banks a Big Chance. Never both. The
 * bank holds `moments.bank`; when full the newest replaces the oldest. An old live moment that ran out goes; one still
 * open that a new match replaces is banked if it could change its result.
 */
export function takeMoments(state: ClubState, fixtures: readonly FixtureResult[], clubId: string | number, config: GameConfig, now: number): { state: ClubState, banked: number } {
  let live = state.live && state.live.expiresAt !== null && state.live.expiresAt > now ? state.live : null
  let chances = [...state.chances]
  let banked = 0
  for (const fixture of fixtures) {
    if (fixture.no < 0)
      continue
    if (fixture.kickoffAt >= now - config.moments.liveWindowMinutes * MINUTE) {
      // A match kicked off straight after another replaces its live moment: one that could still change the result
      // goes to the bank as a Big Chance, as if the match had been missed.
      if (live && live.fixtureNo !== fixture.no && earnsBigChance(live)) {
        chances = [...chances, { ...live, live: false, expiresAt: null }].slice(-config.moments.bank)
        banked++
      }
      live = chanceFor(fixture, clubId, config, true, now)
    }
    else if (earnsBigChance(fixture)) {
      chances = [...chances, chanceFor(fixture, clubId, config, false, now)].slice(-config.moments.bank)
      banked++
    }
  }
  return { state: { ...state, live, chances }, banked: Math.min(banked, config.moments.bank) }
}

function findChance(state: ClubState, fixtureNo: number, now: number): Chance {
  if (state.live && state.live.fixtureNo === fixtureNo) {
    if (state.live.expiresAt !== null && state.live.expiresAt <= now)
      throw new GameRuleError('expired', 'That moment has passed.')
    return state.live
  }
  const chance = state.chances.find(entry => entry.fixtureNo === fixtureNo)
  if (!chance)
    throw new GameRuleError('no-chance', 'There is no chance to play for that match.')
  return chance
}

function without(state: ClubState, fixtureNo: number): ClubState {
  return { ...state, live: state.live?.fixtureNo === fixtureNo ? null : state.live, chances: state.chances.filter(entry => entry.fixtureNo !== fixtureNo) }
}

/**
 * Starts a match moment: one try, so it leaves the bank (or the live slot) now, and the ticket carries it. Free: no
 * energy. Difficulty follows the league the club is in now.
 */
export function startChance(ctx: FlowContext, fixtureNo: number): FlowResult {
  const { state, now, config } = ctx
  const chance = findChance(state, fixtureNo, now)
  const number = state.ticketsIssued + 1
  const cabinet = CHANCE_CABINET[chance.kind]
  // Clinical in the side that played makes it easier; stamped on the ticket, so the server replays it the same.
  const clinical = playedValue(state, 'clinical', config)
  const ticket: Ticket = { id: String(number), kind: 'chance', cabinet, seed: `${ctx.clubId}:chance:${fixtureNo}:${number}`, issuedAt: now, paid: false, tier: state.league.tier, chance, ...(clinical > 0 ? { boost: clinical } : {}) }
  return { state: { ...without(state, fixtureNo), ticketsIssued: number, ticket } }
}

/** Lets a moment go ("Let it play", or no tap in time): it counts as a miss, and the result stands. */
export function skipChance(ctx: FlowContext, fixtureNo: number): FlowResult {
  findChance(ctx.state, fixtureNo, ctx.now)
  return { state: without(ctx.state, fixtureNo) }
}

/** How a fixture changes when a moment is scored. The api and the mock apply it to the stored match with `changeFixture`. */
export interface FixtureChange {
  no: number
  kind: ChanceKind
  minute: number
  goalsFor: number
  goalsAgainst: number
  result: MatchResult
  /** Points and coins the match is worth now (what it paid before plus the difference). */
  points: number
  coins: number
  promotedTo: number | null
}

export interface ChanceResult {
  kind: ChanceKind
  fixtureNo: number
  scored: boolean
  score: number
  max: number
  /** The result before and after. The same when the moment was missed. */
  before: MatchResult
  after: MatchResult
  goalsFor: number
  goalsAgainst: number
  /** What it paid on top of the match. Points are 0 when the club has left that league since (coins only). */
  points: number
  coins: number
  promotedTo: number | null
  /** Whether that promotion was as champions, top of the table. */
  champion: boolean
  /** What going up paid (promotion and title rewards), when it did. */
  rewards: Reward[]
  change: FixtureChange | null
  /** Missed, and back for one more go, free: only the first match's penalty, so a first miss teaches rather than ends. */
  again: boolean
  /** What the manager did, for the match's report. */
  trace: LiveMomentTrace
}

const resultOf = (goalsFor: number, goalsAgainst: number): MatchResult => (goalsFor > goalsAgainst ? 'win' : goalsFor === goalsAgainst ? 'draw' : 'loss')

/** What scoring a moment would do to its match, before it is played: the score and result after, and what it adds. */
export interface ChanceOutcome {
  goalsFor: number
  goalsAgainst: number
  before: MatchResult
  after: MatchResult
  /** League points it adds: 0 once the club has left the league the match was in. */
  points: number
  coins: number
}

/**
 * What scoring a moment would do: one goal for us (or one of theirs kept out) moves the result a step at most, a loss
 * by one to a draw, a draw to a win. The app shows this before the kick; `finishChance` pays it after.
 */
export function chanceOutcome(chance: Chance, state: Pick<ClubState, 'league'>, config: GameConfig): ChanceOutcome {
  const goalsFor = chance.goalsFor + (chance.kind === 'save' ? 0 : 1)
  const goalsAgainst = chance.goalsAgainst - (chance.kind === 'save' ? 1 : 0)
  const after = resultOf(goalsFor, goalsAgainst)
  // A friendly (the first match is one) pays coins only: it was never in the league table.
  const sameLeague = chance.fixtureNo >= 0 && chance.tier === state.league.tier
  return {
    goalsFor,
    goalsAgainst,
    before: chance.result,
    after,
    points: sameLeague ? pointsFor(after, config) - pointsFor(chance.result, config) : 0,
    // With the Prestige bonus of the league the match was in, as the match itself paid.
    coins: withPrestige(coinsFor(after, config), chance.tier, config) - withPrestige(coinsFor(chance.result, config), chance.tier, config),
  }
}

/**
 * Scores the moment from the game's taps, replayed with the ticket's seed at the ticket's difficulty. Scored: a goal
 * for us (or one of theirs kept out), the result moves up and the difference in points and coins is paid. Points go
 * to the league only while the club is still in it; if they reach the gate, the club goes up there and then.
 */
export function finishChance(ctx: FlowContext, taps: AnyTaps): FlowResult<ChanceResult> {
  const { state, config } = ctx
  const ticket = state.ticket
  if (!ticket || ticket.kind !== 'chance' || !ticket.chance || !ticket.cabinet)
    throw new GameRuleError('no-ticket', 'Start the moment first.')
  const chance = ticket.chance
  const played = playConfig(config, ticket)
  const { score, max, playMs } = scorePlay(ticket.cabinet, ticket.seed, taps, played)
  checkTiming(ticket, playMs, ctx)
  const scored = chanceScored(chance.kind, score, config)
  const cleared: ClubState = recordProgress({ ...state, ticket: null }, 'playChances')
  const missed: ChanceResult = { kind: chance.kind, fixtureNo: chance.fixtureNo, scored: false, score, max, before: chance.result, after: chance.result, goalsFor: chance.goalsFor, goalsAgainst: chance.goalsAgainst, points: 0, coins: 0, promotedTo: null, champion: false, rewards: [], change: null, again: false, trace: playedTrace(chance, false, traceAction(ticket, taps, played)) }
  // The first match's penalty, missed the first time: back as the live moment for one more go, free.
  if (!scored && chance.fixtureNo === DEBUT_NO && !chance.retried)
    return { state: { ...cleared, live: { ...chance, retried: true } }, extra: { ...missed, again: true } }
  // A miss can be taken again once, for a while, by watching an ad (see `applyAdReward`); a second miss cannot, and
  // nor can one whose goal would not change the result (a win already, or a loss by two or more), which would spend an
  // ad on nothing.
  if (!scored) {
    const worthAnother = !chance.retried && chanceOutcome(chance, state, config).after !== chance.result
    return { state: { ...cleared, ads: { ...cleared.ads, missedChance: worthAnother ? { chance, at: ctx.now } : null } }, extra: missed }
  }

  const { goalsFor, goalsAgainst, after: moved, points, coins } = chanceOutcome(chance, state, config)
  const sameLeague = chance.fixtureNo >= 0 && chance.tier === state.league.tier

  // In the league the match was in, the table takes the new score and the points go towards the gate; a club that has
  // gone up since only gets the coins.
  const amended = sameLeague
    ? amendLeague(state.league, { rival: chanceRival(chance, config), before: [chance.goalsFor, chance.goalsAgainst], after: [goalsFor, goalsAgainst], points }, ctx.now, config)
    : { league: state.league, promotion: null }
  const promotedTo = amended.promotion?.tier ?? null

  let next: ClubState = { ...cleared, league: amended.league, coins: state.coins + coins }
  const ledger: LedgerEntry[] = coins > 0 ? [{ currency: 'coins', amount: coins, reason: chance.live ? 'live-moment' : 'big-chance', ref: `fixture ${chance.fixtureNo}` }] : []
  let rewards: Reward[] = []
  if (amended.promotion) {
    const paid = applyPromotion(next, amended.promotion, config)
    next = paid.state
    ledger.push(...paid.ledger)
    rewards = paid.rewards
  }
  if (moved === 'win' && chance.result !== 'win')
    next = addXp(next, config.pass.xp.win, config)
  const change: FixtureChange = {
    no: chance.fixtureNo,
    kind: chance.kind,
    minute: chance.minute,
    goalsFor,
    goalsAgainst,
    result: moved,
    // A friendly's match was never worth league points.
    points: chance.fixtureNo < 0 ? 0 : pointsFor(chance.result, config) + points,
    coins: withPrestige(coinsFor(moved, config), chance.tier, config),
    promotedTo,
  }
  return { state: next, ledger, extra: { ...missed, trace: { ...missed.trace, outcome: 'scored' }, scored: true, after: moved, goalsFor, goalsAgainst, points, coins, promotedTo, champion: amended.promotion?.champion ?? false, rewards, change } }
}

/**
 * The stored match with a scored moment in it: the new score and result, and the moment in the events (a goal for
 * us at its minute, or their goal turned into a save), so the report tells it. Pure: the api and the mock both use it.
 */
export function changeFixture(fixture: FixtureResult, change: FixtureChange): FixtureResult {
  let events: MatchEvent[]
  if (change.kind === 'save') {
    const conceded = fixture.events.flatMap((event, position) => (event.side === 'against' && event.kind === 'goal' ? [position] : []))
    const at = conceded.find(position => fixture.events[position].minute === change.minute) ?? conceded[conceded.length - 1]
    events = fixture.events.map((event, position) => (position === at ? { ...event, kind: 'save', chance: 'save' } : event))
  }
  else {
    // The shooter: whoever scored most for us in this match, else a forward slot.
    const slot = fixture.events.find(event => event.side === 'for' && event.kind === 'goal')?.slot ?? 4
    events = [...fixture.events, { minute: change.minute, side: 'for' as const, kind: 'goal' as const, slot, chance: change.kind }]
      .sort((a, b) => a.minute - b.minute || (a.kind === 'goal' ? -1 : 1))
  }
  return {
    ...fixture,
    goalsFor: change.goalsFor,
    goalsAgainst: change.goalsAgainst,
    result: change.result,
    points: change.points,
    coins: change.coins,
    promotedTo: change.promotedTo ?? fixture.promotedTo,
    events,
  }
}
