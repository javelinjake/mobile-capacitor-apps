import { defineAction, lockRows } from '@ld/backend'
import { giveToTreasury } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { crewSelf, findCrew, refuse, relId } from '../crew/crew-data'
import { flowContext, mutateClub } from '../game/mutate-club'

// The crew treasury: a member gives coins from their club, and the crew's total grows. Both in one transaction, with
// the crew's row locked, so two members giving at once both count. Only this action changes a crew's treasury.

export const giveToTreasuryAction = defineAction({
  path: '/crew/treasury/give',
  rateLimit: { limit: 30, windowMs: 60_000 },
  handler: async (ctx) => {
    const coins = (ctx.body as { coins?: unknown } | null)?.coins
    if (typeof coins !== 'number' || !Number.isFinite(coins))
      throw new APIError('Send coins as a number.', 400)
    let treasury = 0
    const response = await mutateClub(ctx, async (input) => {
      const self = await crewSelf(ctx, input.game, input.now)
      if (!self.active)
        throw refuse('crew-none', 'Join a crew to give to its treasury.')
      const crewId = relId(self.active.crew as never) as number
      await lockRows(ctx.req, 'crews', 'id', crewId)
      const crew = await findCrew(ctx, crewId)
      if (!crew)
        throw refuse('crew-none', 'Join a crew to give to its treasury.')
      const given = giveToTreasury(flowContext(input), coins)
      treasury = (crew.treasury ?? 0) + coins
      await ctx.payload.update({ collection: 'crews', id: crewId, data: { treasury }, depth: 0, overrideAccess: true, req: ctx.req })
      return given
    })
    return { body: { ...response, treasury } }
  },
})

export const crewTreasuryActions = [giveToTreasuryAction]
