import type { AdReward, ClubState } from './club-state'
import type { GameConfig } from './config'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import { dayIndex, shelfCapacity } from './advance'
import { AD_REWARDS } from './club-state'
import { energyAt, energyMax, regenMs } from './energy'
import { GameRuleError } from './errors'
import { bump, usedToday } from './flow-packs'
import { saveStreak, streakStatus } from './flow-rewards'

const MINUTE = 60_000

export interface AdOffer {
  /** It can be taken now. */
  open: boolean
  /** How many more today, after this. */
  left: number
  /** Why it cannot be, for the error: `early`, `used`, or the reason the reward itself is not there. */
  why?: 'early' | 'used' | 'nothing'
}

/**
 * Whether a League Pass holder may take this reward with no ad. Not the pack: a pack is random, and a pack paid for by
 * the Pass would be a paid random item (PEGI 16). Pass holders watch the ad for it, like everyone else.
 */
export function passSkipsAd(reward: AdReward): boolean {
  return reward !== 'pack'
}

/** Whether one reward is there to be made, before counting the daily cap. */
function available(reward: AdReward, state: ClubState, config: GameConfig, now: number): boolean {
  const { ads } = config
  switch (reward) {
    case 'stadium':
      return !!state.ads.lastStadium && state.ads.lastStadium.coins >= 1 && now - state.ads.lastStadium.at <= ads.stadiumWindowMinutes * MINUTE
    case 'arcade':
      return energyAt(state, config, now) < 1
    case 'chance':
      return !!state.ads.missedChance && now - state.ads.missedChance.at <= ads.chanceWindowMinutes * MINUTE
    case 'pack':
      return state.idle.shelfPacks < shelfCapacity(state.idle, config)
    case 'streak':
      return streakStatus(state.calendar, dayIndex(now, config), config).saveable
  }
}

/**
 * Every reward an ad can bring, and whether each is on offer now. Nothing is offered until the club has played its
 * first league match. Each has a daily cap. The app shows a button only for an open one; the server checks again.
 */
export function adOffers(state: ClubState, config: GameConfig, now: number): Record<AdReward, AdOffer> {
  const day = dayIndex(now, config)
  const early = state.league.fixtureNo < config.ads.afterMatches
  return Object.fromEntries(AD_REWARDS.map((reward) => {
    const left = Math.max(0, config.ads.perDay[reward] - usedToday(state.ads.used[reward], day))
    const why = early ? 'early' : left < 1 ? 'used' : available(reward, state, config, now) ? undefined : 'nothing'
    return [reward, { open: why === undefined, left: why === undefined ? left - 1 : left, ...(why ? { why } : {}) }]
  })) as Record<AdReward, AdOffer>
}

const REFUSED: Record<NonNullable<AdOffer['why']>, string> = {
  early: 'Play your first league match first.',
  used: 'That one is used up for today. It comes back tomorrow.',
  nothing: 'There is nothing to make better right now.',
}

/**
 * Pays one rewarded ad (or the League Pass's free go at it): the stadium's last collection again, one more arcade
 * play, the Big Chance just missed back in the bank (once), a pack on the shelf, or a broken streak kept. Checked
 * against `adOffers` here, on the server, whatever the phone thought.
 */
export function applyAdReward(ctx: FlowContext, reward: AdReward): FlowResult<{ reward: AdReward, coins: number }> {
  const { state, config, now } = ctx
  if (!AD_REWARDS.includes(reward))
    throw new GameRuleError('ad-reward', 'That is not something an ad pays for.')
  const offer = adOffers(state, config, now)[reward]
  if (!offer.open)
    throw new GameRuleError(`ad-${offer.why}`, REFUSED[offer.why!])

  const counted: ClubState = { ...state, ads: { ...state.ads, used: { ...state.ads.used, [reward]: bump(state.ads.used[reward], dayIndex(now, config)) } } }
  const ledger: LedgerEntry[] = []
  let next: ClubState = counted
  let coins = 0
  switch (reward) {
    case 'stadium': {
      coins = state.ads.lastStadium!.coins
      next = { ...counted, coins: counted.coins + coins, ads: { ...counted.ads, lastStadium: null } }
      ledger.push({ currency: 'coins', amount: coins, reason: 'ad-stadium' })
      break
    }
    case 'arcade': {
      // One point of energy: the bar is full one regeneration sooner. Measured from an empty bar at today's ceiling:
      // energy spent under the League Pass's higher one can leave `fullAt` further off than an empty bar is now that
      // the Pass has ended, and taking one step off that would still read as no energy.
      const regen = regenMs(counted, config)
      const empty = now + energyMax(counted, config) * regen
      next = { ...counted, energy: { ...counted.energy, fullAt: Math.min(counted.energy.fullAt, empty) - regen } }
      break
    }
    case 'chance': {
      const { chance } = state.ads.missedChance!
      const back = { ...chance, live: false, expiresAt: null, retried: true }
      // The bank is kept oldest first and full banks keep their newest (as `takeMoments` does), so with no room the
      // oldest other chance makes way: never the one the player has just watched an ad to take again.
      const others = counted.chances.filter(entry => entry.fixtureNo !== chance.fixtureNo)
      next = { ...counted, chances: [back, ...others.slice(Math.max(0, others.length - (config.moments.bank - 1)))], ads: { ...counted.ads, missedChance: null } }
      break
    }
    case 'pack':
      next = { ...counted, idle: { ...counted.idle, shelfPacks: counted.idle.shelfPacks + 1 } }
      break
    case 'streak': {
      const kept = saveStreak({ ...ctx, state: counted }, 'ad')
      next = kept.state
      ledger.push(...(kept.ledger ?? []))
      break
    }
  }
  return { state: next, ledger, extra: { reward, coins } }
}
