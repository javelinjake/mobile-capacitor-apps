import type { AnyTaps, Cabinet } from '@ld/pixel-pitch-core'
import { defineAction } from '@ld/backend'
import { CABINETS, collectIdle, collectStadium, collectTray, finishPlay, finishWarmup, seenFrom, skipPlay, startPlay, startWarmup, upgradeStadium } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { flowContext, mutateClub } from '../game/mutate-club'

// The stadium, the arcade and the warm-up (a free play of one arcade game before a match). A game is started (the server issues a ticket with a seed and the
// time) and finished (the phone sends its taps; the server replays them with that seed and checks the clock), so a
// phone cannot send a score of its own.

const limits = { rateLimit: { limit: 60, windowMs: 60_000 } }

function cabinetOf(body: Record<string, unknown>): Cabinet {
  if (!CABINETS.includes(body.cabinet as Cabinet))
    throw new APIError(`Send cabinet: one of ${CABINETS.map(name => `"${name}"`).join(', ')}.`, 400)
  return body.cabinet as Cabinet
}

export const collectStadiumAction = defineAction({
  path: '/game/stadium/collect',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => collectStadium(flowContext(input))) }),
})

/** The stadium's coins and the arcade tray's tokens in one tap: the Club screen's Collect and Welcome back. */
export const collectIdleAction = defineAction({
  path: '/game/idle/collect',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => collectIdle(flowContext(input))) }),
})

export const upgradeStadiumAction = defineAction({
  path: '/game/stadium/upgrade',
  ...limits,
  handler: async (ctx) => {
    // A stand to build (`north`, `south`, `east`, `west`), or none for the cheapest next level.
    const stand = ctx.body?.stand
    if (stand !== undefined && (typeof stand !== 'string' || stand.length > 20))
      throw new APIError('Send stand as a stand id.', 400)
    // `level`: the level the manager saw it would reach, so an instant level sent again is not built twice.
    return { body: await mutateClub(ctx, input => upgradeStadium(flowContext(input), stand, seenFrom(ctx.body?.level, 'level'))) }
  },
})

export const collectTrayAction = defineAction({
  path: '/game/arcade/collect',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => collectTray(flowContext(input))) }),
})

export const startPlayAction = defineAction({
  path: '/game/arcade/start',
  ...limits,
  handler: async (ctx) => {
    const cabinet = cabinetOf(ctx.body)
    return { body: await mutateClub(ctx, input => startPlay(flowContext(input), cabinet, ctx.body.paid === true)) }
  },
})

export const finishPlayAction = defineAction({
  path: '/game/arcade/finish',
  ...limits,
  handler: async (ctx) => {
    const cabinet = cabinetOf(ctx.body)
    const taps = ctx.body.taps
    // Each cabinet has its own shape (see CabinetTaps in core); the rules check it before replaying the play.
    if (!Array.isArray(taps))
      throw new APIError('Send taps: what the game recorded.', 400)
    return { body: await mutateClub(ctx, input => finishPlay(flowContext(input), cabinet, taps as AnyTaps)) }
  },
})

/** Skips a play of a game already scored in this league: one energy, paid as the best score there (see skipPlay in core). */
export const skipPlayAction = defineAction({
  path: '/game/arcade/skip',
  ...limits,
  handler: async (ctx) => {
    const cabinet = cabinetOf(ctx.body)
    return { body: await mutateClub(ctx, input => skipPlay(flowContext(input), cabinet)) }
  },
})

export const startWarmupAction = defineAction({
  path: '/game/warmup/start',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => startWarmup(flowContext(input))) }),
})

export const finishWarmupAction = defineAction({
  path: '/game/warmup/finish',
  ...limits,
  handler: async (ctx) => {
    const taps = ctx.body.taps
    // The warm-up is a play of the arcade game its ticket names, so the taps are that cabinet's shape; the rules check it.
    if (!Array.isArray(taps))
      throw new APIError('Send taps: what the warm-up game recorded.', 400)
    return { body: await mutateClub(ctx, input => finishWarmup(flowContext(input), taps as AnyTaps)) }
  },
})

export const arcadeActions = [collectStadiumAction, collectIdleAction, upgradeStadiumAction, collectTrayAction, startPlayAction, finishPlayAction, skipPlayAction, startWarmupAction, finishWarmupAction]
