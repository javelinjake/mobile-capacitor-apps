import type { ActionContext } from '@ld/backend'
import type { ClubIdentity, ClubState, ClubView, FixtureChange, FixtureResult, FlowContext, FlowResult, GameConfig, GameResponse, LiveMomentTrace, MatchReport, OwnedCard } from '@ld/pixel-pitch-core'
import type { Card, Club } from '../../payload-types'
import type { LoadedGame } from './load'
import type { CaughtUp } from './persist/caught-up'
import { createHmac } from 'node:crypto'
import { findAll, lockRows, serverNow } from '@ld/backend'
import { alignTable, backfillTable, collapseDuplicates, expiredLive, isGameRuleError, normaliseCard, snapshotScore, syncClub, takeSnapshot, upgradeState } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { findCupSides } from '../cup/opponents'
import { loadGame } from './load'
import { stateJson, writeClubRow } from './persist/club-row'
import { reviseFixtures, writeFixtures } from './persist/fixtures'
import { ledgerEntries, writeLedger } from './persist/ledger'
import { settleReports } from './persist/reports'
import { writeSquad } from './persist/squad'
import { recordSnapshot } from './snapshots'

/** What a game action decided (the rules' `FlowResult`), plus matches an action played itself (the debut). */
export interface Outcome<T> extends Omit<FlowResult<T>, 'extra'> {
  fixtures?: FixtureResult[]
  /** Matches already stored whose result a scored moment changed. */
  fixtureChanges?: FixtureChange[]
  /** A new kit or crest, stored on the club beside the state. */
  identity?: ClubIdentity
  /** Reports of matches the action settled itself that are not fixtures (a cup tie, a Gauntlet match). */
  reports?: MatchReport[]
  /** What the manager did in a match's live moment or Big Chance (played or let go), for its report. */
  liveTraces?: Array<{ fixtureNo: number, trace: LiveMomentTrace }>
  /** Extra fields for the response. */
  extra?: T
}

export interface GameInput {
  game: LoadedGame
  club: Club
  state: ClubState
  /** The squad the rules see: one card per footballer. */
  cards: OwnedCard[]
  /**
   * The card rows as they are in the database, when they differ from `cards` (a squad from before copies stacked,
   * folded by `collapseDuplicates`). Saving diffs against these, so the folded rows are deleted.
   */
  stored?: OwnedCard[]
  now: number
  /** Mixed into the seeds of this request's rolls (see `rollSecret`). */
  secret?: string
}

export type { ClubView, GameResponse }
export { stateJson }

export const toOwnedCard = (doc: Card): OwnedCard => normaliseCard({ id: String(doc.id), playerId: doc.playerId, stars: doc.stars, trained: doc.trained, copies: doc.copies })

export function toClubView(club: Club, state: ClubState, version: number): ClubView {
  return {
    id: club.id,
    name: club.name,
    crest: club.crest,
    kitPrimary: club.kitPrimary,
    kitSecondary: club.kitSecondary,
    state,
    version,
  }
}

/** A rule from `core` refused the request: answer 400 with its code, which the app shows. Anything else is a bug. */
export function asApiError(error: unknown): unknown {
  return isGameRuleError(error) ? new APIError(error.message, 400, { code: error.code }, true) : error
}

/** Runs a rule from `core`, turning a refused request into a 400 the app can show. */
export function rule<T>(run: () => T): T {
  try {
    return run()
  }
  catch (error) {
    throw asApiError(error)
  }
}

/**
 * Locks the caller's club row for the rest of the action's transaction. Every game action that writes the club calls
 * this first, so two devices acting at once are applied one after the other.
 */
export async function lockClub(ctx: ActionContext) {
  await lockRows(ctx.req, 'clubs', 'owner_id', Number(ctx.user.id))
}

export async function findClub(ctx: ActionContext): Promise<Club | undefined> {
  const result = await ctx.payload.find({ collection: 'clubs', where: { owner: { equals: ctx.user.id } }, limit: 1, depth: 0, overrideAccess: false, user: ctx.user, req: ctx.req })
  return result.docs[0]
}

export async function findCards(ctx: ActionContext): Promise<OwnedCard[]> {
  const cards = await findAll(ctx.payload, { collection: 'cards', where: { owner: { equals: ctx.user.id } }, depth: 0, sort: 'id', overrideAccess: false, user: ctx.user, req: ctx.req })
  return cards.map(toOwnedCard)
}

/** The club's state, with any field added since it was saved filled in. */
export const readState = (club: Club, config: GameConfig) => upgradeState(club.state as unknown as ClubState, config)

/**
 * A club saved before the league table was stored has it rebuilt from its matches in the current tier, once: the
 * next save keeps it. The same seeds, so it comes out as if it had always been kept. Points from matches no longer
 * stored are put back into the club's row (`alignTable`), so the record always adds up to the points.
 */
async function withTable(ctx: ActionContext, state: ClubState, clubId: number, config: GameConfig): Promise<ClubState> {
  if (state.league.table)
    return { ...state, league: alignTable(state.league, clubId, config) }
  const found = await ctx.payload.find({
    collection: 'fixtures',
    where: { and: [{ owner: { equals: ctx.user.id } }, { tier: { equals: state.league.tier } }, { no: { greater_than_equal: state.league.tierStartNo ?? 0 } }] },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req: ctx.req,
  })
  const fixtures = found.docs as unknown as FixtureResult[]
  return { ...state, league: alignTable({ ...state.league, table: backfillTable(fixtures, state.league, clubId, config) }, clubId, config) }
}

/** The club's kit and crest, as the shop rules take them. */
export const identityOf = (club: Club): ClubIdentity => ({ crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary })

/**
 * The secret behind a club's packs and matches until it is next saved. Without one, a seed is only the club's id and
 * a counter, which anyone with the app's code can work out: they could see the next pack before choosing which kind
 * to buy, or try every lineup against the next match. It changes with every save (`version`), so what a player can
 * see afterwards (a played match's seed) says nothing about the next roll.
 */
export function rollSecret(serverSecret: string, club: Pick<Club, 'id' | 'version'>): string {
  return createHmac('sha256', serverSecret).update(`rolls:${club.id}:${club.version}`).digest('hex')
}

/** What the rules need to run an action for this club, at the server's now. */
export function flowContext(input: GameInput): FlowContext {
  return { state: input.state, cards: input.cards, catalogue: input.game.catalogue, players: input.game.players, config: input.game.config, clubId: input.club.id, now: input.now, secret: input.secret }
}

/**
 * Writes the outcome of a game action, one step at a time, all in the action's transaction (every step is given its
 * `req`): the squad, the matches played and revised, their reports and the careers they settle, the ledger, the crew
 * snapshot, and last the club row with its version check. A failure at any step undoes every step before it.
 */
export async function saveClub<T>(ctx: ActionContext, input: GameInput, outcome: Outcome<T>, caughtUp: CaughtUp): Promise<GameResponse & T> {
  const { req, user } = ctx
  const { club, game, now } = input

  const squad = await writeSquad(req, user.id, input, outcome, outcome.state)
  const cards = squad.cards
  let state = squad.state

  const fixtures = [...caughtUp.fixtures, ...(outcome.fixtures ?? [])]
  await writeFixtures(req, user.id, fixtures, game.config.version)
  const changed = await reviseFixtures(req, user.id, outcome.fixtureChanges ?? [])

  const settled = await settleReports(req, user.id, input, outcome, caughtUp, changed, state)
  state = settled.state

  await writeLedger(req, user.id, ledgerEntries(caughtUp, outcome), state)

  // The fielded side as it stands now, for the crew games, when this action changed it: no read unless it did.
  const snapshotKey = await recordSnapshot(req, user.id, { state, cards, players: game.players, config: game.config, now }, club.snapshotKey)

  const version = await writeClubRow(req, club, state, snapshotKey, outcome.identity)

  return {
    club: toClubView({ ...club, ...outcome.identity }, state, version),
    cards,
    fixtures,
    ...(changed.length > 0 ? { changedFixtures: changed } : {}),
    ...(settled.changed ? { reportsChanged: true as const } : {}),
    events: caughtUp.events,
    now,
    configVersion: game.config.version,
    ...(outcome.extra ?? {} as T),
  }
}

/**
 * The shape of every game action after onboarding: load the caller's club and squad, catch it up to the server's
 * now (shelf, gems, matches), apply the action's rule, and save the lot with a version check.
 */
export async function mutateClub<T = object>(ctx: ActionContext, apply: (input: GameInput) => Outcome<T> | Promise<Outcome<T>>): Promise<GameResponse & T> {
  const now = serverNow(ctx.req)
  const game = await loadGame(ctx.payload)
  await lockClub(ctx)
  const club = await findClub(ctx)
  if (!club)
    throw new APIError('Create your club first.', 404, { code: 'no-club' }, true)
  const stored = await findCards(ctx)
  const saved = await withTable(ctx, readState(club, game.config), club.id, game.config)
  // A squad from before copies stacked is folded to one card per footballer first, before any match is played with it.
  const squad = collapseDuplicates({ cards: stored, lineup: saved.lineup, formation: saved.formation, players: game.players, config: game.config })
  const cards = squad.cards

  const secret = rollSecret(ctx.payload.secret, club)
  const before = squad.changed ? { ...saved, lineup: squad.lineup } : saved
  // Real clubs to meet, when a level cup starts in this sync.
  const strength = snapshotScore(takeSnapshot(before, cards, game.players, game.config), game.config)
  const cupSides = await findCupSides(ctx.req, { ownerId: ctx.user.id, clubId: club.id, state: before, now, config: game.config, serverSecret: ctx.payload.secret, strength })
  const synced = syncClub({ state: before, cards, players: game.players, clubId: club.id, config: game.config, now, secret, cupSides })
  const input: GameInput = { game, club, state: synced.state, cards, now, secret, ...(squad.changed ? { stored } : {}) }
  let outcome: Outcome<T>
  try {
    outcome = await apply(input)
  }
  catch (error) {
    throw asApiError(error)
  }
  return saveClub(ctx, input, outcome, { ...synced, expired: expiredLive(before, synced.state, now), trophiesBefore: before.trophies })
}
