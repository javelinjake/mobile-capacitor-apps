import type { ActionContext } from '@ld/backend'
import type { ShirtId } from '@ld/pixel-pitch-core'
import { defineAction, serverNow } from '@ld/backend'
import { BASE_KITS, chooseShirt, CREST_COUNT, foundClub, hasBlockedWord, kickOffNow, markNewsSeen, newClubState, pickGoal, playFriendly, seenFrom, sellCard, sellCards, setCardLock, setLineup, SHIRT_IDS, trainInClub, upgradeInClub } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { nudgeOpponents } from '../crew/clash'
import { loadGame } from '../game/load'
import { findClub, flowContext, mutateClub, rule, saveClub, stateJson } from '../game/mutate-club'

// Every game action is a defineAction: signed in, idempotent on its Idempotency-Key, rate limited and run in one
// transaction. The client says what it wants; the rules in @ld/pixel-pitch-core decide what happens.

const HEX = /^#[0-9a-f]{6}$/i

function text(body: Record<string, unknown>, key: string): string {
  const value = body[key]
  if (typeof value !== 'string')
    throw new APIError(`Send ${key}.`, 400)
  return value
}

function cardId(body: Record<string, unknown>, key = 'cardId'): string {
  const value = body[key]
  if (typeof value !== 'string' && typeof value !== 'number')
    throw new APIError(`Send ${key}.`, 400)
  return String(value)
}

/** Onboarding: names the club, picks crest and kit, signs the starter squad and plays the scripted first win. */
export const createClubAction = defineAction({
  path: '/game/club',
  rateLimit: { limit: 5, windowMs: 60_000 },
  handler: async (ctx: ActionContext) => {
    const { body, payload, req, user } = ctx
    const name = text(body, 'name').trim()
    const crest = Number(body.crest)
    const kitPrimary = text(body, 'kitPrimary')
    const kitSecondary = text(body, 'kitSecondary')
    if (name.length < 2 || name.length > 24)
      throw new APIError('A club name is 2 to 24 characters.', 400, { code: 'name' }, true)
    // Crew-mates and opponents see it.
    if (hasBlockedWord(name))
      throw new APIError('Choose a name without rude words. Other players can see it.', 400, { code: 'name-words' }, true)
    if (!Number.isInteger(crest) || crest < 0 || crest >= CREST_COUNT)
      throw new APIError('Pick one of the crests.', 400, { code: 'crest' }, true)
    if (!HEX.test(kitPrimary) || !HEX.test(kitSecondary))
      throw new APIError('Kit colours are #rrggbb.', 400, { code: 'kit' }, true)
    // A new club picks one of the free kits; the others are in the shop.
    if (!BASE_KITS.some(kit => kit.primary.toLowerCase() === kitPrimary.toLowerCase() && kit.secondary.toLowerCase() === kitSecondary.toLowerCase()))
      throw new APIError('Pick one of the kits.', 400, { code: 'kit' }, true)
    if (await findClub(ctx))
      throw new APIError('You already have a club.', 409, { code: 'club-exists' }, true)

    const now = serverNow(req)
    const game = await loadGame(payload)
    // The club is created empty first, to have the id that seeds its starter squad and its first match.
    const club = await payload.create({
      collection: 'clubs',
      data: { owner: Number(user.id), name, crest, kitPrimary, kitSecondary, state: stateJson(newClubState(now, game.config)), version: 0, tier: 1, points: 0, coins: 0, foundedAt: new Date(now).toISOString() },
      depth: 0,
      overrideAccess: true,
      req,
    })

    const founded = rule(() => foundClub({ clubId: club.id, now, config: game.config, catalogue: game.catalogue, players: game.players }))
    const response = await saveClub(ctx, { game, club, state: founded.state, cards: [], now }, {
      state: founded.state,
      cards: founded.cards,
      source: 'starter',
      fixtures: [founded.debut],
      ledger: [{ currency: 'coins', amount: founded.debut.coins, reason: 'debut' }],
    }, { fixtures: [], events: founded.events })
    return { status: 201, body: response }
  },
})

/** Catches the club up to now. The app calls it on launch and on every resume. */
export const syncAction = defineAction({
  path: '/game/sync',
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: async ctx => ({ body: await mutateClub(ctx, ({ state }) => ({ state })) }),
})

/** Saves the formation and who plays where, and answers with the lineup's score. */
export const lineupAction = defineAction({
  path: '/game/lineup',
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: async (ctx) => {
    const formation = text(ctx.body, 'formation')
    const lineup = ctx.body.lineup
    if (!Array.isArray(lineup) || lineup.some(id => id !== null && typeof id !== 'string' && typeof id !== 'number'))
      throw new APIError('Send lineup as five card ids (null for an empty slot).', 400)
    const ids = lineup.map(id => (id === null ? null : String(id)))

    let changed = false
    const response = await mutateClub(ctx, ({ state, cards }) => {
      const next = setLineup(state, formation, ids, cards, ctx.body.saveAs)
      changed = next.formation !== state.formation || next.lineup.some((id, slot) => id !== state.lineup[slot])
      return { state: next }
    })
    // Between the reveal and kick-off of a Crew Clash day, tonight's opponent hears about it.
    if (changed)
      await nudgeOpponents(ctx, await loadGame(ctx.payload), response.now, response.club.name)
    return { body: response }
  },
})

/** Sells a bench card for coins. */
export const sellAction = defineAction({
  path: '/game/sell',
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: async (ctx) => {
    const id = cardId(ctx.body)
    return {
      body: await mutateClub(ctx, ({ state, cards, game }) => {
        const sold = sellCard(state, cards, id, game.players, game.config)
        return { state: sold.state, cards: sold.cards, ledger: [{ currency: 'coins', amount: sold.coins, reason: 'sell', ref: id }] }
      }),
    }
  },
})

/** Locks a card so it is never sold, or unlocks it. Body: `{ cardId, locked }`. */
export const lockAction = defineAction({
  path: '/game/lock',
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async (ctx) => {
    const id = cardId(ctx.body)
    const locked = (ctx.body as { locked?: unknown } | null)?.locked
    if (typeof locked !== 'boolean')
      throw new APIError('Say whether to lock or unlock.', 400)
    return { body: await mutateClub(ctx, ({ state, cards }) => ({ state: setCardLock(state, cards, id, locked) })) }
  },
})

/**
 * Puts a special shirt on a footballer, or takes it off. Body: `{ playerId, shirt }`, shirt one of `SHIRT_IDS` or
 * null. Refused for a shirt they have not earned. Cosmetic: nothing else changes.
 */
export const shirtAction = defineAction({
  path: '/game/shirt',
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: async (ctx) => {
    const { playerId, shirt } = (ctx.body ?? {}) as { playerId?: unknown, shirt?: unknown }
    if (typeof playerId !== 'string' || playerId.length === 0 || playerId.length > 80 || (shirt !== null && !(SHIRT_IDS as readonly unknown[]).includes(shirt)))
      throw new APIError('Send playerId and shirt (a shirt id, or null to take it off).', 400)
    return { body: await mutateClub(ctx, (input) => {
      if (!input.game.config.matchday.switches.careers)
        throw new APIError('Special shirts are not open yet.', 409, { code: 'careers-off' }, true)
      return chooseShirt(flowContext(input), playerId, shirt as ShirtId | null)
    }) }
  },
})

/** The most cards one bulk sale can take: a full bench, and then some. */
const SELL_MANY_LIMIT = 100

/** Sells several bench cards at once, all or none. */
export const sellManyAction = defineAction({
  path: '/game/sell-many',
  rateLimit: { limit: 30, windowMs: 60_000 },
  handler: async (ctx) => {
    const ids = ctx.body.cardIds
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > SELL_MANY_LIMIT || ids.some(id => typeof id !== 'string' && typeof id !== 'number'))
      throw new APIError(`Send cardIds: 1 to ${SELL_MANY_LIMIT} card ids.`, 400)
    const cardIds = ids.map(String)
    return {
      body: await mutateClub(ctx, ({ state, cards, game }) => {
        const sold = sellCards(state, cards, cardIds, game.players, game.config)
        return { state: sold.state, cards: sold.cards, ledger: [{ currency: 'coins', amount: sold.coins, reason: 'sell', ref: `${sold.sold} players` }] }
      }),
    }
  },
})

/** Merges a card's spare copies into its next star. The card keeps its id, so it stays in the lineup. */
export const upgradeAction = defineAction({
  path: '/game/upgrade',
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: async (ctx) => {
    const id = cardId(ctx.body)
    return {
      body: await mutateClub(ctx, ({ state, cards, game }) => {
        const merged = upgradeInClub(state, cards, id, game.config, seenFrom((ctx.body as { stars?: unknown } | null)?.stars, 'stars'))
        return { state: merged.state, cards: merged.cards, source: 'merge' }
      }),
    }
  },
})

/** Spends coins on +1 rating for a card. */
export const trainAction = defineAction({
  path: '/game/train',
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: async (ctx) => {
    const id = cardId(ctx.body)
    // Paid in coins, or in arcade tokens when the player picks them.
    const pay = (ctx.body as { pay?: unknown } | null)?.pay === 'tokens' ? 'tokens' : 'coins'
    return {
      body: await mutateClub(ctx, ({ state, cards, game }) => {
        const trained = trainInClub(state, cards, id, game.players, game.config, pay, seenFrom((ctx.body as { trained?: unknown } | null)?.trained, 'trained'))
        const ledger = pay === 'tokens'
          ? [{ currency: 'tokens' as const, amount: trained.tokens ?? 0, reason: 'train', ref: id }]
          : [{ currency: 'coins' as const, amount: trained.coins, reason: 'train', ref: id }]
        return { state: trained.state, cards: trained.cards, ledger }
      }),
    }
  },
})

/** A friendly, played now with the lineup as it is. The rules decide the match and what it pays; it is saved like any other. */
export const friendlyAction = defineAction({
  path: '/game/friendly',
  rateLimit: { limit: 20, windowMs: 60_000 },
  handler: async ctx => ({
    body: await mutateClub(ctx, (input) => {
      const result = playFriendly(flowContext(input))
      return { ...result, fixtures: [result.extra!.fixture] }
    }),
  }),
})

/**
 * Plays the next league match now: free in the opening run, then for gems a few times a day. The rules play and pay
 * it as on the timer; its coins and any promotion are in the result's ledger. The request names the match and the gem
 * price the player was shown (`fixtureNo`, `gems`), and is refused if either has moved on.
 */
export const kickoffAction = defineAction({
  path: '/game/league/kickoff',
  rateLimit: { limit: 20, windowMs: 60_000 },
  handler: async (ctx) => {
    const { fixtureNo, gems } = ctx.body as { fixtureNo?: unknown, gems?: unknown }
    if (!Number.isInteger(fixtureNo) || !Number.isInteger(gems) || (gems as number) < 0)
      throw new APIError('Send fixtureNo and gems: the match and the price you were shown.', 400)
    const quote = { fixtureNo: fixtureNo as number, gems: gems as number }
    return {
      body: await mutateClub(ctx, (input) => {
        const result = kickOffNow(flowContext(input), quote)
        return { ...result, fixtures: [result.extra!.fixture] }
      }),
    }
  },
})

/**
 * The player has seen the club news added at `at` (`state.news.at`). News added since, including by this request's own
 * catch-up, has a newer `at` and stays to be seen.
 */
export const newsSeenAction = defineAction({
  path: '/game/news/seen',
  rateLimit: { limit: 30, windowMs: 60_000 },
  handler: async (ctx) => {
    const at = (ctx.body as { at?: unknown } | null)?.at
    if (typeof at !== 'number' || !Number.isFinite(at))
      throw new APIError('Send at: the news you have seen.', 400)
    return { body: await mutateClub(ctx, ({ state }) => ({ state: markNewsSeen(state, at) })) }
  },
})

const goalChoice = defineAction({
  path: '/game/goal-choice',
  rateLimit: { limit: 10, windowMs: 60_000 },
  handler: async (ctx) => {
    const id = text(ctx.body, 'id')
    return { body: await mutateClub(ctx, ({ state, now, game }) => ({
      state: { ...state, highlights: pickGoal(state.highlights, id, now, game.config) },
    })) }
  },
})

export const gameActions = [goalChoice, createClubAction, syncAction, lineupAction, sellAction, lockAction, sellManyAction, upgradeAction, trainAction, friendlyAction, kickoffAction, newsSeenAction, shirtAction]
