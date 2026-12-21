import { defineAction } from '@ld/backend'
import { buildGround, collectTraining, equipProject, pickAcademy, seenFrom, startProject, startTraining } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { flowContext, mutateClub } from '../game/mutate-club'

// The club's grounds: the buildings beside the stadium. The server decides the price, the time and whether the one
// build slot is free; a build finishes on its own, on the server's clock, in the sync after its time.

const limits = { rateLimit: { limit: 30, windowMs: 60_000 } }

export const buildGroundAction = defineAction({
  path: '/game/grounds/build',
  ...limits,
  handler: async (ctx) => {
    const id = ctx.body?.id
    if (typeof id !== 'string' || id.length > 20)
      throw new APIError('Send id as a building id.', 400)
    // `level`: the level the manager saw it would reach, so an instant level sent again is not built twice.
    return { body: await mutateClub(ctx, input => buildGround(flowContext(input), id, seenFrom(ctx.body?.level, 'level'))) }
  },
})

/** Puts a player in a training-ground session: paid now, +1 trained when collected after it ends. */
export const startTrainingAction = defineAction({
  path: '/game/grounds/training/start',
  ...limits,
  handler: async (ctx) => {
    const cardId = ctx.body?.cardId
    if (typeof cardId !== 'string' || cardId.length > 40)
      throw new APIError('Send cardId as a card id.', 400)
    return { body: await mutateClub(ctx, input => startTraining(flowContext(input), cardId)) }
  },
})

/** Collects every training session that has ended. An action, not part of the sync: a catch-up never writes cards. */
export const collectTrainingAction = defineAction({
  path: '/game/grounds/training/collect',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => collectTraining(flowContext(input))) }),
})

/** Takes one player from the youth academy's intake, free. The server decides the three and when the next comes. */
export const pickAcademyAction = defineAction({
  path: '/game/grounds/academy/pick',
  ...limits,
  handler: async (ctx) => {
    const playerId = ctx.body?.playerId
    if (typeof playerId !== 'string' || playerId.length > 40)
      throw new APIError('Send playerId as a player id.', 400)
    return { body: await mutateClub(ctx, input => pickAcademy(flowContext(input), playerId)) }
  },
})

/**
 * Starts a club project for the honour and at the price the manager saw. Body: `{ projectId, honour, cost }`. The
 * rules check it again: projects open, the project slot free, the honour still unused by that project, the price.
 */
export const startProjectAction = defineAction({
  path: '/game/projects/start',
  ...limits,
  handler: async (ctx) => {
    const { projectId, honour, cost } = (ctx.body ?? {}) as { projectId?: unknown, honour?: unknown, cost?: unknown }
    if (typeof projectId !== 'string' || projectId.length > 20 || typeof honour !== 'string' || honour.length > 80 || !Number.isInteger(cost))
      throw new APIError('Send projectId, honour and cost as you saw them.', 400)
    return { body: await mutateClub(ctx, input => startProject(flowContext(input), { projectId, honour, cost: cost as number })) }
  },
})

/** Puts a built edition of a project on show, or takes the project off show. Body: `{ projectId, doneId | null }`. Free. */
export const equipProjectAction = defineAction({
  path: '/game/projects/equip',
  ...limits,
  handler: async (ctx) => {
    const { projectId, doneId } = (ctx.body ?? {}) as { projectId?: unknown, doneId?: unknown }
    if (typeof projectId !== 'string' || projectId.length > 20 || (doneId !== null && (typeof doneId !== 'string' || doneId.length > 40)))
      throw new APIError('Send projectId, and doneId or null.', 400)
    return { body: await mutateClub(ctx, input => equipProject(flowContext(input), { projectId, doneId: doneId as string | null })) }
  },
})

export const groundsActions = [buildGroundAction, startTrainingAction, collectTrainingAction, pickAcademyAction, startProjectAction, equipProjectAction]
