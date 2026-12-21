import type { PassTrack } from '@ld/pixel-pitch-core'
import { defineAction } from '@ld/backend'
import { claimAccountBonus, claimAlbumSet, claimAll, claimCalendar, claimFreePack, claimGoal, claimPassTier, claimQuest, saveStreak } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { flowContext, mutateClub } from '../game/mutate-club'

// Daily goals, the free pack, the login calendar, the League Pass and the album. Progress is counted by the server
// as things happen (a match won, a pack opened); these only collect what is owed.

const limits = { rateLimit: { limit: 60, windowMs: 60_000 } }

export const claimGoalAction = defineAction({
  path: '/game/goals/claim',
  ...limits,
  handler: async (ctx) => {
    const goalId = ctx.body.goalId
    if (typeof goalId !== 'string')
      throw new APIError('Send goalId.', 400)
    return { body: await mutateClub(ctx, input => claimGoal(flowContext(input), goalId)) }
  },
})

/** Claims the quest chain's current step, once it is done: the server checks both, and pays its rewards. */
export const claimQuestAction = defineAction({
  path: '/game/quests/claim',
  ...limits,
  handler: async (ctx) => {
    const stepId = ctx.body.stepId
    if (typeof stepId !== 'string')
      throw new APIError('Send stepId.', 400)
    return { body: await mutateClub(ctx, input => claimQuest(flowContext(input), stepId)) }
  },
})

export const claimFreePackAction = defineAction({
  path: '/game/goals/free-pack',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => claimFreePack(flowContext(input))) }),
})

/**
 * Keeps a login streak broken by a missed day: free with the League Pass, or for gems. Keeping it by watching an ad
 * is paid only from the ad network's own callback, never from here.
 */
export const saveStreakAction = defineAction({
  path: '/game/calendar/save',
  ...limits,
  handler: async (ctx) => {
    const via = ctx.body.via
    if (via !== 'pass' && via !== 'gems')
      throw new APIError('Send via: "pass" or "gems".', 400)
    return { body: await mutateClub(ctx, input => saveStreak(flowContext(input), via)) }
  },
})

export const claimCalendarAction = defineAction({
  path: '/game/calendar/claim',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => claimCalendar(flowContext(input))) }),
})

export const claimPassTierAction = defineAction({
  path: '/game/pass/claim',
  ...limits,
  handler: async (ctx) => {
    const { track, tier } = ctx.body
    if (typeof track !== 'string' || typeof tier !== 'number')
      throw new APIError('Send track ("free" or "premium") and tier.', 400)
    return { body: await mutateClub(ctx, input => claimPassTier(flowContext(input), track as PassTrack, tier)) }
  },
})

export const claimAlbumSetAction = defineAction({
  path: '/game/album/claim',
  ...limits,
  handler: async (ctx) => {
    const setId = ctx.body.setId
    if (typeof setId !== 'string')
      throw new APIError('Send setId.', 400)
    return { body: await mutateClub(ctx, input => claimAlbumSet(flowContext(input), setId)) }
  },
})

/** Everything that is waiting, in one call and one transaction: the stadium, the tray, the calendar, the free pack, goals, Pass tiers and album sets. */
export const claimAllAction = defineAction({
  path: '/game/claim-all',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => claimAll(flowContext(input))) }),
})

/**
 * The welcome gift for saving the club to an account, once per club. A guest is refused: the gift is for the account,
 * so a club that is still only on this phone cannot take it.
 */
export const claimAccountBonusAction = defineAction({
  path: '/game/account-bonus/claim',
  ...limits,
  handler: async (ctx) => {
    if ((ctx.user as { isAnonymous?: boolean | null }).isAnonymous)
      throw new APIError('Save your club to an account first: the gift comes with it.', 400, { code: 'account-bonus-guest' }, true)
    return { body: await mutateClub(ctx, input => claimAccountBonus(flowContext(input))) }
  },
})

export const rewardActions = [claimAccountBonusAction, claimAllAction, claimGoalAction, claimQuestAction, claimFreePackAction, claimCalendarAction, saveStreakAction, claimPassTierAction, claimAlbumSetAction]
