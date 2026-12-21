import type { OwnedCard } from './cards'
import type { Player } from './catalogue'
import type { Chance, ClubState } from './club-state'
import type { GameConfig } from './config'
import type { CupSides } from './cup'
import type { LedgerEntry } from './flow'
import type { FixtureResult, LineupForMatch } from './league'
import type { PoolPlayer } from './lineup'
import type { MatchOutcome } from './match'
import type { WelcomeBackEvent } from './state'
import type { TieNews } from './tie-news'
import { hashSeed } from '@ld/utils/random/rng'
import { advance, dayIndex, notificationTimes } from './advance'
import { albumPower, albumSets, recordCollected } from './album'
import { expireAllComers } from './all-comers'
import { sellValue, toFielded, train, TRAINING_BLOCKED, trainingCost, upgradeCard } from './cards'
import { catchUpLeague } from './club-league'
import { DEBUT_NO, newClubState } from './club-state'
import { advanceCups, cupById } from './cup'
import { GameRuleError } from './errors'
import { settleBuild } from './flow-grounds'
import { NEW_CARD_PREFIX } from './flow-packs'
import { checkNotTraining } from './flow-training'
import { coinsFor, generateRivals } from './league'
import { autoPick, scoreLineup, SLOT_COUNT } from './lineup'
import { playMatch } from './match'
import { addNews } from './news'
import { rollStarterSquad } from './packs'
import { FORMATIONS, isFormationId } from './positions'
import { bumpCount, closeSeason, grantReward, recordProgress, rollDaily, seasonOf } from './progress'
import { settleProject } from './projects'
import { checkSeen } from './seen'

const DAY = 24 * 60 * 60_000

export type { Cabinet, Chance, ChanceKind, ClubState, DailyGoal, DayCounter, PackSource, PendingPack, Ticket } from './club-state'
export { newClubState, upgradeState } from './club-state'

/** Looks up a catalogue player by id. The api passes the `players` collection, the app its cached copy. */
export type PlayerLookup = (playerId: string) => Player | undefined

/** The lineup as the match engine sees it. A slot whose card is gone (sold) plays empty. */
export function lineupForMatch(state: Pick<ClubState, 'formation' | 'lineup' | 'album'>, cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig): LineupForMatch {
  const byId = new Map(cards.map(card => [card.id, card]))
  const slots = state.lineup.map((cardId) => {
    const card = cardId ? byId.get(cardId) : undefined
    const player = card ? players(card.playerId) : undefined
    return card && player ? { fielded: toFielded(card, player, config), name: player.name } : null
  })
  return {
    formation: state.formation,
    players: slots.map(slot => slot?.fielded ?? null),
    names: slots.map(slot => slot?.name ?? null),
    bonus: albumPower(state, config),
  }
}

export interface SyncResult {
  state: ClubState
  /** For the welcome-back summary. Empty when nothing happened. */
  events: WelcomeBackEvent[]
  /** Gems, coins and tokens paid by the catch-up itself (season end, promotions), for the api's ledger. */
  ledger: LedgerEntry[]
  /** Matches played in this catch-up, oldest first. The api stores them; the app replays the last. */
  fixtures: FixtureResult[]
  /** Cup ties the catch-up played or decided, for their reports. */
  ties: TieNews[]
}

/**
 * Brings a club up to `now`: fills the pack shelf, grants the day's gems and plays every league match that fell due,
 * paying their coins. Pure, and the same whether it runs every five minutes or once a day (below the catch-up limit),
 * which the tests check. Every api call runs this first, so every action sees an up-to-date club.
 */
export function syncClub(input: { state: ClubState, cards: readonly OwnedCard[], players: PlayerLookup, clubId: string | number, config: GameConfig, now: number, secret?: string, cupSides?: CupSides }): SyncResult {
  const { cards, players, clubId, config, now, secret } = input
  // The Pass lasts for the season it was bought for, on the server's clock.
  const hasPass = input.state.idle.passSeason === seasonOf(now, config)
  const idle = advance({ ...input.state.idle, hasPass }, config, now)
  // A new day brings new goals; a new season pays what was left on the Pass and clears it. Both before matches, so a
  // match counts for today.
  const season = closeSeason(rollDaily({ ...input.state, idle: idle.state }, now, clubId, config), now, config)
  let state = season.state
  const ledger: LedgerEntry[] = [...season.ledger]
  const lineup = lineupForMatch(state, cards, players, config)
  const league = catchUpLeague({ state, lineup, clubId, config, now, secret })
  state = league.state
  ledger.push(...league.ledger)
  const today = dayIndex(now, config)

  const events = [...idle.events]
  if (season.rewards.length > 0)
    events.push({ type: 'season-end', rewards: season.rewards })
  events.push(...league.events)

  // Last week's All-Comers line-up lets its players go.
  state = expireAllComers(state, now, config)
  // Level cups: ties whose day has gone, and a new run when one is due. After the league, on the same line-up.
  const cups = advanceCups({ state, lineup: { formation: lineup.formation, players: [...lineup.players], names: [...(lineup.names ?? [])], bonus: lineup.bonus ?? 0 }, clubId, config, now, secret, sides: input.cupSides })
  state = cups.state
  ledger.push(...cups.ledger)
  if (cups.played.length > 0 && state.cups.run) {
    const cup = cupById(state.cups.run.cup, config)
    events.push({ type: 'cup', cup: cup?.name ?? 'Cup', played: cups.played.length, won: cups.played.filter(tie => tie.result === 'win').length, status: state.cups.run.status })
  }

  // A build whose time has come is finished, as of its own time, so the order of visits never matters.
  const settled = settleBuild(state, config, now)
  state = settled.state
  state = settleProject(state, now).state

  // Back after a few days away: the return gift, once, from the last visit on the server's clock.
  const away = input.state.lastSyncAt === undefined ? 0 : now - input.state.lastSyncAt
  if (away >= config.comeback.afterDays * DAY && config.comeback.rewards.length > 0) {
    for (const reward of config.comeback.rewards) {
      const paid = grantReward(state, reward, 'comeback')
      state = paid.state
      ledger.push(...paid.ledger)
    }
    events.push({ type: 'comeback', days: Math.floor(away / DAY), rewards: config.comeback.rewards })
  }
  // A missed login day breaks the streak only from the first sync since that rule began, so none was lost to it.
  state = { ...state, lastSyncAt: Math.max(now, input.state.lastSyncAt ?? now), calendar: { ...state.calendar, strictFrom: state.calendar.strictFrom ?? today } }

  // Kept on the club until the player has seen it: this answer may be replaced before it is shown.
  state = addNews(state, events, league.fixtures, config, now, settled.built ? [settled.built] : [])

  return {
    state: { ...state, league: league.league, coins: state.coins + league.coins },
    events,
    ledger,
    fixtures: league.fixtures,
    ties: cups.ties,
  }
}

/**
 * Sets the formation and who plays where. Every id must be one of the player's own cards, once. Empty slots are
 * allowed (a new club has fewer than five players), and so is a lineup with no goalkeeper: it just plays badly.
 */
export function setLineup(state: ClubState, formation: string, lineup: ReadonlyArray<string | null>, cards: readonly OwnedCard[], saveAs?: unknown): ClubState {
  if (!isFormationId(formation))
    throw new GameRuleError('formation', 'That formation does not exist.')
  if (lineup.length !== SLOT_COUNT)
    throw new GameRuleError('lineup-size', `A lineup has ${SLOT_COUNT} slots.`)
  const owned = new Set(cards.map(card => card.id))
  const chosen = lineup.filter((id): id is string => id !== null)
  if (chosen.some(id => !owned.has(id)))
    throw new GameRuleError('not-owned', 'One of those players is not in your squad.')
  if (new Set(chosen).size !== chosen.length)
    throw new GameRuleError('duplicate', 'A player can only fill one slot.')
  if (saveAs !== undefined) {
    if (typeof saveAs !== 'string' || !['First team', 'Mixed', 'Nations', 'Clubs', 'Custom'].includes(saveAs))
      throw new GameRuleError('invalid-side', 'Choose a saved side.')
    if (chosen.length !== SLOT_COUNT)
      throw new GameRuleError('incomplete-side', 'Fill all five places first.')
    const players = chosen.map(id => cards.find(card => card.id === id)!.playerId)
    return { ...state, savedSides: { ...state.savedSides, [saveAs]: { formation, players } } }
  }
  return { ...state, formation, lineup: [...lineup] }
}

/** Every alert time for the club: the idle timers and the next kick-off ("full time" fires when it has been played). */
export function clubNotificationTimes(state: ClubState, config: GameConfig, now: number) {
  const times = notificationTimes(state.idle, config, now)
  // The arcade is ready when the energy is full or the tray is, whichever comes first (the tray alone if energy is full).
  const energyFullAt = state.energy.fullAt > now ? state.energy.fullAt : null
  return {
    ...times,
    arcadeReadyAt: energyFullAt === null ? times.traysFullAt : Math.min(energyFullAt, times.traysFullAt),
    nextKickoffAt: state.league.nextKickoffAt,
  }
}

/** A card the rules have just made. The api replaces `id` with the database id once it is stored. */

export interface CardChange {
  state: ClubState
  /** The squad after the change. Ids starting with `NEW_CARD_PREFIX` are new cards. */
  cards: OwnedCard[]
  /** Coins gained (selling) or spent (training, as a negative number). */
  coins: number
  /** Tokens spent (training paid in tokens), as a negative number. */
  tokens?: number
}

function findCard(cards: readonly OwnedCard[], cardId: string) {
  const card = cards.find(entry => entry.id === cardId)
  if (!card)
    throw new GameRuleError('not-owned', 'That player is not in your squad.')
  return card
}

function playerOf(card: OwnedCard, players: PlayerLookup) {
  const player = players(card.playerId)
  if (!player)
    throw new Error(`Card ${card.id} refers to ${card.playerId}, which is not in the catalogue.`)
  return player
}

/** Sells a bench card for coins. A player in the lineup must be taken out first. */
export function sellCard(state: ClubState, cards: readonly OwnedCard[], cardId: string, players: PlayerLookup, config: GameConfig): CardChange {
  const card = findCard(cards, cardId)
  if (state.lineup.includes(cardId))
    throw new GameRuleError('in-lineup', 'Take this player out of the lineup before selling.')
  if (state.locked.includes(cardId))
    throw new GameRuleError('locked', `${playerOf(card, players).name} is locked. Unlock them to sell.`)
  if (state.allComers?.lineup.includes(cardId))
    throw new GameRuleError('in-cup', `${playerOf(card, players).name} is in your All-Comers Cup line-up.`)
  checkNotTraining(state, cardId, playerOf(card, players).name)
  const coins = sellValue(card, playerOf(card, players), config)
  return { state: { ...state, coins: state.coins + coins }, cards: cards.filter(entry => entry.id !== cardId), coins }
}

/**
 * Sells several bench cards at once, all or none: every id must be the club's, once, and none may be in the lineup.
 * Each pays its `sellValue` (spare copies included).
 */
export function sellCards(state: ClubState, cards: readonly OwnedCard[], cardIds: readonly string[], players: PlayerLookup, config: GameConfig): CardChange & { sold: number } {
  if (cardIds.length === 0)
    throw new GameRuleError('none', 'Choose at least one player to sell.')
  if (new Set(cardIds).size !== cardIds.length)
    throw new GameRuleError('duplicate', 'Each player can only be sold once.')
  let coins = 0
  for (const cardId of cardIds) {
    const card = findCard(cards, cardId)
    if (state.lineup.includes(cardId))
      throw new GameRuleError('in-lineup', `${playerOf(card, players).name} is in the lineup. Take them out before selling.`)
    if (state.locked.includes(cardId))
      throw new GameRuleError('locked', `${playerOf(card, players).name} is locked. Unlock them to sell.`)
    if (state.allComers?.lineup.includes(cardId))
      throw new GameRuleError('in-cup', `${playerOf(card, players).name} is in your All-Comers Cup line-up.`)
    checkNotTraining(state, cardId, playerOf(card, players).name)
    coins += sellValue(card, playerOf(card, players), config)
  }
  const sold = new Set(cardIds)
  return { state: { ...state, coins: state.coins + coins }, cards: cards.filter(card => !sold.has(card.id)), coins, sold: cardIds.length }
}

/** Locks a card so it can't be sold, or unlocks it. Locks on cards the club no longer has are dropped. */
export function setCardLock(state: ClubState, cards: readonly OwnedCard[], cardId: string, locked: boolean): ClubState {
  findCard(cards, cardId)
  const owned = new Set(cards.map(card => card.id))
  const others = state.locked.filter(id => id !== cardId && owned.has(id))
  return { ...state, locked: locked ? [...others, cardId] : others }
}

/**
 * Merges a card's spare copies into its next star (+6 rating). The card keeps its id and place in the lineup, its
 * training and any copies left over. `seenStars`: the stars the player saw, so a merge sent again is not a second.
 */
export function upgradeInClub(state: ClubState, cards: readonly OwnedCard[], cardId: string, config: GameConfig, seenStars?: number): CardChange & { before: OwnedCard, after: OwnedCard } {
  const before = findCard(cards, cardId)
  checkSeen(before.stars, seenStars, 'That player has moved up a star since. Here is how they stand now.')
  const after = upgradeCard(before, config)
  return { state: bumpCount(state, 'merges'), cards: cards.map(card => (card.id === cardId ? after : card)), coins: 0, before, after }
}

/** Spends coins on +1 rating. `seenTrained`: the training the player saw, so a session sent again is not a second. */
export function trainInClub(state: ClubState, cards: readonly OwnedCard[], cardId: string, players: PlayerLookup, config: GameConfig, pay: 'coins' | 'tokens' = 'coins', seenTrained?: number): CardChange {
  const card = findCard(cards, cardId)
  checkSeen(card.trained, seenTrained, 'That player has been trained since. Here is how they stand now.')
  checkNotTraining(state, cardId, playerOf(card, players).name)
  const next = trainingCost(card, playerOf(card, players), config)
  if ('blocked' in next)
    throw new GameRuleError(next.blocked, TRAINING_BLOCKED[next.blocked])
  if (pay === 'tokens' && state.tokens < next.tokens)
    throw new GameRuleError('tokens', `Training costs ${next.tokens} tokens.`)
  if (pay === 'coins' && state.coins < next.cost)
    throw new GameRuleError('coins', `Training costs ${next.cost} coins.`)
  const trained = train(card, playerOf(card, players), config)
  const paid = pay === 'tokens' ? { ...state, tokens: state.tokens - next.tokens } : { ...state, coins: state.coins - next.cost }
  return {
    state: recordProgress(paid, 'trainPlayers'),
    cards: cards.map(entry => (entry.id === cardId ? trained.card : entry)),
    coins: pay === 'coins' ? -next.cost : 0,
    ...(pay === 'tokens' ? { tokens: -next.tokens } : {}),
  }
}

/**
 * The scripted first match from onboarding: a friendly against the weakest League 5 side, outside the league table.
 * Seeds are tried in order until it finishes level with a goal each side or more and nothing scored after
 * `onboarding.debutChanceMinute`, where the player takes a penalty to win it (the live moment it returns). With the
 * minute at 0, or no such seed, it is a win with no moment, as before. Fixed for a club, but a real simulated match.
 */
export function playDebut(input: { state: ClubState, cards: readonly OwnedCard[], players: PlayerLookup, clubId: string | number, config: GameConfig, now: number }): { state: ClubState, fixture: FixtureResult, chance: Chance | null } {
  const { state, cards, players, clubId, config, now } = input
  const lineup = lineupForMatch(state, cards, players, config)
  const score = scoreLineup(lineup.formation, lineup.players, config)
  const rival = generateRivals(1, config)[0]
  const minute = config.onboarding.debutChanceMinute
  const level = (outcome: MatchOutcome) => outcome.result === 'draw' && outcome.goalsFor > 0 && outcome.events.every(event => event.kind !== 'goal' || event.minute < minute)
  const wanted = minute > 0 ? [level, (outcome: MatchOutcome) => outcome.result === 'win'] : [(outcome: MatchOutcome) => outcome.result === 'win']

  for (const [step, wants] of wanted.entries()) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const outcome = playMatch({
        formation: lineup.formation,
        att: score.att,
        def: score.def,
        xgFor: score.xgFor,
        xgAgainst: score.xgAgainst,
        slots: score.slots.map(slot => ({ role: slot.role, score: slot.score })),
        opponent: { formation: rival.formation, att: rival.att, def: rival.def, roles: rival.roles },
        seed: hashSeed(clubId, 'debut', attempt),
      }, config)
      if (!wants(outcome))
        continue
      const coins = coinsFor(outcome.result, config)
      const fixture: FixtureResult = {
        no: DEBUT_NO,
        formation: lineup.formation,
        squads: { ours: FORMATIONS[lineup.formation].roles.map((_, slot) => lineup.names?.[slot] ?? 'A trialist'), theirs: rival.names },
        tier: 1,
        kickoffAt: now,
        rival: { index: rival.index, name: rival.name, formation: rival.formation, rating: rival.rating, att: rival.att, def: rival.def },
        goalsFor: outcome.goalsFor,
        goalsAgainst: outcome.goalsAgainst,
        result: outcome.result,
        points: 0,
        coins,
        events: outcome.events,
        warmupBonus: 0,
        promotedTo: null,
      }
      const chance: Chance | null = minute > 0 && step === 0
        ? { fixtureNo: DEBUT_NO, kind: 'penalty', minute, tier: 1, live: true, expiresAt: now + config.moments.liveWindowMinutes * 6 * 60_000, goalsFor: outcome.goalsFor, goalsAgainst: outcome.goalsAgainst, result: outcome.result, rival: rival.index }
        : null
      return { state: { ...state, coins: state.coins + coins }, fixture, chance }
    }
  }
  throw new GameRuleError('debut', 'Field at least one player to play the first match.')
}

export interface FoundedClub {
  state: ClubState
  /** The starter squad. Ids start with `NEW_CARD_PREFIX`: the store gives them real ones. */
  cards: OwnedCard[]
  /** The scripted first match: level, with the player's penalty to come (`state.live`), or a win. */
  debut: FixtureResult
  events: WelcomeBackEvent[]
}

/**
 * Onboarding in one place: a new club, a starter squad of five (one Pro) fielded by auto-pick, the scripted first
 * win, today's gems and goals, and the starter players in the album. The api and the browser mock both call this, so
 * a club starts the same way wherever it is made.
 */
export function foundClub(input: { clubId: string | number, now: number, config: GameConfig, catalogue: readonly Player[], players: PlayerLookup }): FoundedClub {
  const { clubId, now, config, catalogue, players } = input
  const state = newClubState(now, config)
  const starters = rollStarterSquad({ catalogue, seed: `starter:${clubId}`, config })
  const cards: OwnedCard[] = starters.map((player, index) => ({ id: `${NEW_CARD_PREFIX}${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))
  const pool: PoolPlayer[] = cards.map((card, index) => ({ id: card.id, ...toFielded(card, starters[index], config) }))
  const fielded = setLineup(state, state.formation, autoPick(state.formation, pool, config).ids, cards)
  const debut = playDebut({ state: fielded, cards, players, clubId, config, now })
  const collected = recordCollected(debut.state, starters.map(player => player.id), albumSets(catalogue, config))
  // The first session has packs to open, a league match that kicks off within minutes, and the starter offer on sale
  // for its first few days (the app shows it after the first league win).
  const started: ClubState = {
    ...collected,
    live: debut.chance,
    idle: { ...collected.idle, shelfPacks: config.onboarding.starterShelfPacks },
    league: { ...collected.league, nextKickoffAt: now + config.league.firstMatchMinutes * 60_000 },
    starterOffer: { until: now + config.shop.starterHours * 3_600_000, bought: false },
  }
  // Catch up at once, which grants today's gems and sets today's goals. No league match is due yet.
  const synced = syncClub({ state: started, cards, players, clubId, config, now })
  return { state: synced.state, cards, debut: debut.fixture, events: synced.events }
}
