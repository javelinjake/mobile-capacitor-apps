import type { PlayerRequest, Position } from '@ld/pixel-pitch-core'
import { defineAction } from '@ld/backend'
import { arcadePack, buyPack, buyProPack, buyRequest, buyTransfer, decidePack, openPack, REQUEST_KINDS } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { flowContext, mutateClub } from '../game/mutate-club'

// Every pack action is the rules' own function run on the club's state. The server rolls the free packs (the shelf, a
// Star pack). The packs bought with coins or tokens are not random: the app shows their players first and sends them
// back as `shown`, and the server sells them only if they are still what is on offer (see `packOffer`).

const limits = { rateLimit: { limit: 60, windowMs: 60_000 } }

/** The players the app showed for a bought pack, in order: `shown`, a few short ids. */
function shownOf(body: Record<string, unknown>): string[] {
  const shown = body.shown
  if (!Array.isArray(shown) || shown.length > 5 || shown.some(id => typeof id !== 'string' || id.length > 20))
    throw new APIError('Send shown: the ids of the players the pack showed.', 400)
  return shown as string[]
}

/** Opens a pack from the shelf, or a Star pack. The three players wait to be signed or sold. */
export const openPackAction = defineAction({
  path: '/game/packs/open',
  ...limits,
  handler: async (ctx) => {
    const source = ctx.body.source === 'star' ? 'star' : 'shelf'
    return { body: await mutateClub(ctx, input => openPack(flowContext(input), source)) }
  },
})

/** Buys today's extra pack with coins: the players it showed. Body: `{ shown }`. */
export const buyPackAction = defineAction({
  path: '/game/packs/buy',
  ...limits,
  handler: async (ctx) => {
    const shown = shownOf(ctx.body)
    return { body: await mutateClub(ctx, input => buyPack(flowContext(input), shown)) }
  },
})

/** Buys today's Pro pack with coins: three players shown first, one of them Pro or better. Body: `{ shown }`. */
export const proPackAction = defineAction({
  path: '/game/packs/pro',
  ...limits,
  handler: async (ctx) => {
    const shown = shownOf(ctx.body)
    return { body: await mutateClub(ctx, input => buyProPack(flowContext(input), shown)) }
  },
})

/** Buys a named player from today's transfer list. Body: `{ playerId }`. */
export const buyTransferAction = defineAction({
  path: '/game/transfer/buy',
  ...limits,
  handler: async (ctx) => {
    const playerId = ctx.body.playerId
    if (typeof playerId !== 'string' || playerId.length > 20)
      throw new APIError('Send playerId.', 400)
    return { body: await mutateClub(ctx, input => buyTransfer(flowContext(input), playerId)) }
  },
})

/**
 * Signs the footballer the manager chose from a Player Request, as they saw it. Body: `{ request: { kind, target },
 * playerId, day, price }`. The rules check it all again: the day and price, that the footballer still fits, the day's
 * request and signings, the week's Stars and Legends, the coins and the bench.
 */
export const buyRequestAction = defineAction({
  path: '/game/transfer/request',
  ...limits,
  handler: async (ctx) => {
    const { request, playerId, day, price } = ctx.body as { request?: Partial<PlayerRequest>, playerId?: unknown, day?: unknown, price?: unknown }
    if (!request || !REQUEST_KINDS.includes(request.kind as PlayerRequest['kind']) || typeof request.target !== 'string' || request.target.length > 40)
      throw new APIError('Send request: { kind, target }.', 400)
    if (typeof playerId !== 'string' || playerId.length > 20 || !Number.isInteger(day) || !Number.isInteger(price))
      throw new APIError('Send playerId, day and price as you saw them.', 400)
    const asked = { kind: request.kind as PlayerRequest['kind'], target: request.target }
    return { body: await mutateClub(ctx, input => buyRequest(flowContext(input), { request: asked, playerId, day: day as number, price: price as number })) }
  },
})

/** Buys today's Position pack for a chosen position with tokens: the players it showed. Body: `{ position, shown }`. */
export const arcadePackAction = defineAction({
  path: '/game/packs/arcade',
  ...limits,
  handler: async (ctx) => {
    const position = ctx.body.position
    if (typeof position !== 'string')
      throw new APIError('Send position.', 400)
    const shown = shownOf(ctx.body)
    return { body: await mutateClub(ctx, input => arcadePack(flowContext(input), position as Position, shown)) }
  },
})

/**
 * Signs or sells each player from the pending pack. Body: `{ packNo, playerIds, decisions }`, all three from the same
 * reveal: the choices are by position, so the rules apply them only to that pack (`pack-changed` otherwise, with
 * nothing changed). A request without the pack's identity comes from an app made before choices were bound to their
 * pack; it is refused rather than applied to whatever pack is waiting.
 */
export const decidePackAction = defineAction({
  path: '/game/packs/decide',
  ...limits,
  handler: async (ctx) => {
    const { decisions, packNo, playerIds } = ctx.body as { decisions?: unknown, packNo?: unknown, playerIds?: unknown }
    if (!Array.isArray(decisions) || decisions.length > 5 || decisions.some(choice => typeof choice !== 'string'))
      throw new APIError('Send decisions: "sign" or "sell" for each player.', 400)
    if (packNo === undefined && playerIds === undefined)
      throw new APIError('Update the app to sign or sell these players.', 400, { code: 'update-app' }, true)
    if (!Number.isInteger(packNo) || !Array.isArray(playerIds) || playerIds.length > 5 || playerIds.some(id => typeof id !== 'string' || id.length > 20))
      throw new APIError('Send packNo and playerIds: the pack the choices were made for.', 400)
    const choice = { packNo: packNo as number, playerIds: playerIds as string[], decisions: decisions as string[] }
    return { body: await mutateClub(ctx, input => decidePack(flowContext(input), choice)) }
  },
})

export const packActions = [openPackAction, buyPackAction, proPackAction, buyTransferAction, buyRequestAction, arcadePackAction, decidePackAction]
