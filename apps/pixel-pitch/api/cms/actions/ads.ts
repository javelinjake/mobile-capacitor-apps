import type { AdRewardContext } from '@ld/backend'
import type { AdReward } from '@ld/pixel-pitch-core'
import { Buffer } from 'node:buffer'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { defineAction, resolveBackendEnv, serverActionContext, serverNow } from '@ld/backend'
import { AD_REWARDS, adOffers, applyAdReward, GameRuleError, passSkipsAd } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { findClub, flowContext, mutateClub } from '../game/mutate-club'

// Rewarded ads. The player chooses to watch one for a reward; Google tells this server when it was watched to the end
// (the signed callback in @ld/backend), and only then is the reward paid. The phone's word is never enough. The ad
// carries a note this server signed when the ad was asked for: what it is for, for whom, and when. So a callback
// can only pay the club that asked, the reward it asked for, and only for a while. League Pass holders get the same
// rewards, with the same caps, and no ad, except the pack (`passSkipsAd`): a pack is random, so it needs the ad.

const limits = { rateLimit: { limit: 30, windowMs: 60_000 } }
/** How long after asking for an ad its reward can still be paid. */
const NOTE_LIFE_MS = 60 * 60_000

function rewardOf(body: Record<string, unknown>): AdReward {
  if (!AD_REWARDS.includes(body.reward as AdReward))
    throw new APIError(`Send reward: one of ${AD_REWARDS.map(reward => `"${reward}"`).join(', ')}.`, 400)
  return body.reward as AdReward
}

function mac(secret: string, userId: string, reward: string, issuedAt: number) {
  return createHmac('sha256', secret).update(`ads:${userId}:${reward}:${issuedAt}`).digest('base64url')
}

/** The note an ad carries to Google and back: `reward.issuedAt.signature`. */
export const adNote = (secret: string, userId: string, reward: AdReward, issuedAt: number) => `${reward}.${issuedAt}.${mac(secret, userId, reward, issuedAt)}`

/** What a note says, if this server signed it for `userId`. */
export function readAdNote(secret: string, userId: string, note: string): { reward: AdReward, issuedAt: number } | null {
  const [reward, at, signature] = note.split('.')
  const issuedAt = Number(at)
  if (!AD_REWARDS.includes(reward as AdReward) || !Number.isFinite(issuedAt) || !signature)
    return null
  const expected = Buffer.from(mac(secret, userId, reward, issuedAt))
  const given = Buffer.from(signature)
  return expected.length === given.length && timingSafeEqual(expected, given) ? { reward: reward as AdReward, issuedAt } : null
}

/**
 * Asks for an ad: checks the reward is on offer now (so nobody watches an ad for nothing) and answers with the user
 * id and the signed note the ad must carry. Changes nothing.
 */
export const startAdAction = defineAction({
  path: '/game/ad/start',
  ...limits,
  handler: async (ctx) => {
    const reward = rewardOf(ctx.body)
    const userId = String(ctx.user.id)
    const issuedAt = serverNow(ctx.req)
    return {
      body: await mutateClub(ctx, (input) => {
        const offer = adOffers(input.state, input.game.config, input.now)[reward]
        if (!offer.open)
          throw new GameRuleError(`ad-${offer.why}`, 'That is not on offer right now.')
        return { state: input.state, extra: { userId, note: adNote(ctx.payload.secret, userId, reward, issuedAt) } }
      }),
    }
  },
})

/**
 * Takes an ad reward with no ad: for League Pass holders, with the same caps, for every reward but the pack. Everyone
 * else is paid only by Google's callback (a local api with `ADS_TRUST_CLIENT=1` and Google's test ads also pays here).
 */
export const takeAdRewardAction = defineAction({
  path: '/game/ad/reward',
  ...limits,
  handler: async (ctx) => {
    const reward = rewardOf(ctx.body)
    const trusted = resolveBackendEnv().adsTrustClient
    return {
      body: await mutateClub(ctx, (input) => {
        if (!(input.state.idle.hasPass && passSkipsAd(reward)) && !trusted)
          throw new GameRuleError('ad-watch', 'Watch the ad first: the reward is paid when the ad network confirms it.')
        return applyAdReward(flowContext(input), reward)
      }),
    }
  },
})

export const adActions = [startAdAction, takeAdRewardAction]

/**
 * AdMob's verified callback's hook: pays the reward the ad was asked for into the club that asked. Returns what
 * happened, which the callback records: `applied`, or why not (a note this server did not sign, an old one, no club,
 * a capped reward). It never throws for those, so Google does not retry something that cannot succeed.
 */
export async function grantAdReward({ payload, req, user, customData }: AdRewardContext): Promise<string> {
  const note = readAdNote(payload.secret, String(user.id), customData)
  if (!note)
    return 'bad-note'
  if (serverNow(req) - note.issuedAt > NOTE_LIFE_MS)
    return 'stale'
  const ctx = serverActionContext({ payload, req, user: { ...user, collection: 'users' } })
  if (!await findClub(ctx))
    return 'no-club'
  try {
    await mutateClub(ctx, input => applyAdReward(flowContext(input), note.reward))
    return 'applied'
  }
  catch (error) {
    if (error instanceof APIError && error.status === 400)
      return `refused:${(error.data as { code?: string } | undefined)?.code ?? 'rule'}`
    throw error
  }
}
