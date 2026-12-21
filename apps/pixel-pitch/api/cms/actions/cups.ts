import type { KeeperTap } from '@ld/pixel-pitch-core'
import { defineAction } from '@ld/backend'
import { finishShootout, playCupTie, skipShootout, startShootout } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { flowContext, mutateClub } from '../game/mutate-club'

// Level cups. The run lives in the club's state and the catch-up (`syncClub`) enters it and plays the ties a player
// left, so these are only what the player does on the day: play today's tie, and take a level tie's shoot-out. Every
// result is the server's: the tie from its secret seed, the shoot-out replayed from the taps.

const limits = { rateLimit: { limit: 30, windowMs: 60_000 } }

export const playTieAction = defineAction({
  path: '/cup/play-tie',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => playCupTie(flowContext(input))) }),
})

export const startShootoutAction = defineAction({
  path: '/cup/shootout/start',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => startShootout(flowContext(input))) }),
})

function isTap(tap: unknown): tap is KeeperTap | null {
  return tap === null || (typeof tap === 'object' && [(tap as KeeperTap).ms, (tap as KeeperTap).x, (tap as KeeperTap).y].every(Number.isFinite))
}

/** Body: `{ penalties: number[], saves: Array<{ ms, x, y } | null> }`, what the two games recorded. */
export const finishShootoutAction = defineAction({
  path: '/cup/shootout/finish',
  ...limits,
  handler: async (ctx) => {
    const { penalties, saves } = ctx.body
    if (!Array.isArray(penalties) || !penalties.every(Number.isFinite) || !Array.isArray(saves) || !saves.every(isTap))
      throw new APIError('Send penalties and saves: what the games recorded.', 400)
    return { body: await mutateClub(ctx, input => finishShootout(flowContext(input), { penalties: penalties as number[], saves: saves as Array<KeeperTap | null> })) }
  },
})

export const skipShootoutAction = defineAction({
  path: '/cup/shootout/skip',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => skipShootout(flowContext(input))) }),
})

export const cupActions = [playTieAction, startShootoutAction, finishShootoutAction, skipShootoutAction]
