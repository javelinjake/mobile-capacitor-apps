import type { Reward } from './config'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import { dayIndex } from './advance'
import { albumSets, isSetComplete } from './album'
import { GameRuleError } from './errors'
import { addXp, bumpCount, grantReward, tierReached } from './progress'

export const CALENDAR_DAYS = 7

/** Pays a goal's reward when it has been done. It also earns Pass XP. */
export function claimGoal(ctx: FlowContext, goalId: string): FlowResult<{ reward: Reward }> {
  const { state, config } = ctx
  const goal = state.daily.goals.find(entry => entry.id === goalId)
  const definition = config.daily.goals.find(entry => entry.id === goalId)
  if (!goal || !definition)
    throw new GameRuleError('no-goal', 'That is not one of today\'s goals.')
  if (goal.claimed)
    throw new GameRuleError('claimed', 'You have already claimed that goal.')
  if (goal.progress < goal.target)
    throw new GameRuleError('unfinished', 'That goal is not done yet.')

  const marked = { ...state, daily: { ...state.daily, goals: state.daily.goals.map(entry => (entry.id === goalId ? { ...entry, claimed: true } : entry)) } }
  const paid = grantReward(marked, definition.reward, 'goal', goalId)
  return { state: addXp(paid.state, config.pass.xp.goal, config), ledger: paid.ledger, extra: { reward: definition.reward } }
}

/** The Daily Free Pack: one a day, straight onto the shelf (even if the shelf is full). */
export function claimFreePack(ctx: FlowContext): FlowResult<{ packs: number }> {
  const { state, config } = ctx
  if (state.daily.freePackClaimed)
    throw new GameRuleError('claimed', 'You have already taken today\'s free pack.')
  const packs = config.daily.freePackCount
  return {
    state: { ...state, daily: { ...state.daily, freePackClaimed: true }, idle: { ...state.idle, shelfPacks: state.idle.shelfPacks + packs } },
    extra: { packs },
  }
}

interface Calendar { streak: number, lastClaimDay: number, strictFrom?: number }

/** Whole days missed since the last claim, counting only from the day the streak rule began for this club. */
function missedDays(calendar: Calendar, today: number) {
  if (calendar.lastClaimDay < 0)
    return 0
  const since = Math.max(calendar.lastClaimDay, (calendar.strictFrom ?? today) - 1)
  return Math.max(0, today - since - 1)
}

/**
 * What the next calendar claim would be: the day number (1 to 7) it would be, given today, or null when today is
 * claimed. A missed day breaks a streak that was under way: the next claim is day 1 again (unless it is kept, see
 * `saveStreak`). After day 7 it goes round to day 1.
 */
export function nextCalendarDay(calendar: Calendar, day: number) {
  if (calendar.lastClaimDay >= day)
    return null
  if (streakBroken(calendar, day))
    return 1
  return calendar.streak < CALENDAR_DAYS ? calendar.streak + 1 : 1
}

/** A streak under way (between day 1 and day 6) with a day missed since: it starts again unless it is kept. */
function streakBroken(calendar: Calendar, today: number) {
  return calendar.lastClaimDay < today && calendar.streak > 0 && calendar.streak < CALENDAR_DAYS && missedDays(calendar, today) > 0
}

export interface StreakStatus {
  /** The day the next claim would be, or null when today is claimed. */
  next: number | null
  /** Days in a row claimed so far. */
  streak: number
  /** A day was missed and the streak would start again at day 1. */
  broken: boolean
  /** Broken, but recently enough to be kept (`comeback.streakSaveDays`). */
  saveable: boolean
}

/** Everything the streak strip shows: where the streak is, and whether a missed day can still be made good. */
export function streakStatus(calendar: Calendar, today: number, config: FlowContext['config']): StreakStatus {
  const broken = streakBroken(calendar, today)
  return { next: nextCalendarDay(calendar, today), streak: calendar.streak, broken, saveable: broken && missedDays(calendar, today) <= config.comeback.streakSaveDays }
}

/** How a broken streak is kept: free with the League Pass, for gems, or by watching an ad (which the server has seen). */
export type StreakSave = 'pass' | 'gems' | 'ad'

/**
 * Keeps a streak broken by a missed day, within a couple of days: the missed days are forgiven, and today's claim
 * carries on from where it was. Free with the League Pass, `comeback.streakSaveGems` otherwise (or an ad, paid for by
 * `applyAdReward`). It pays nothing itself: the player then claims today's day as usual.
 */
export function saveStreak(ctx: FlowContext, via: StreakSave): FlowResult<{ streak: number }> {
  const { state, config, now } = ctx
  const today = dayIndex(now, config)
  const status = streakStatus(state.calendar, today, config)
  if (!status.broken)
    throw new GameRuleError('not-broken', 'Your streak is still going.')
  if (!status.saveable)
    throw new GameRuleError('too-late', 'That streak was missed too long ago to keep.')
  if (via === 'pass' && !state.idle.hasPass)
    throw new GameRuleError('no-pass', 'Keeping a streak for free needs the League Pass.')
  const cost = via === 'gems' ? config.comeback.streakSaveGems : 0
  if (state.idle.gems < cost)
    throw new GameRuleError('gems', `Keeping your streak costs ${cost} gems.`)
  const kept = { ...state, calendar: { ...state.calendar, lastClaimDay: today - 1 }, idle: { ...state.idle, gems: state.idle.gems - cost } }
  return { state: kept, ...(cost > 0 ? { ledger: [{ currency: 'gems' as const, amount: -cost, reason: 'streak-save' }] } : {}), extra: { streak: status.streak } }
}

/**
 * The 7-day login calendar: one claim a day, each the next reward, ending in three Star packs on day 7, then it
 * starts again at day 1. A missed day starts it again too, unless the streak is kept (`saveStreak`).
 */
export function claimCalendar(ctx: FlowContext): FlowResult<{ day: number, reward: Reward }> {
  const { state, config, now } = ctx
  const today = dayIndex(now, config)
  const day = nextCalendarDay(state.calendar, today)
  if (day === null)
    throw new GameRuleError('claimed', 'You have already claimed today\'s reward. Come back tomorrow.')
  const reward = config.calendar.rewards[day - 1]
  const paid = grantReward(bumpCount({ ...state, calendar: { ...state.calendar, streak: day, lastClaimDay: today } }, 'calendar'), reward, 'calendar', String(day))
  return { state: paid.state, ledger: paid.ledger, extra: { day, reward } }
}

export type PassTrack = 'free' | 'premium'

/** Claims one tier of the Pass. The free track is for everyone; the premium track needs the League Pass. A late Pass unlocks every tier already reached. */
export function claimPassTier(ctx: FlowContext, track: PassTrack, tier: number): FlowResult<{ reward: Reward }> {
  const { state, config } = ctx
  if (track !== 'free' && track !== 'premium')
    throw new GameRuleError('track', 'Choose the free or the premium track.')
  if (!Number.isInteger(tier) || tier < 1 || tier > config.pass.premium.length)
    throw new GameRuleError('tier', 'There is no such tier.')
  if (tier > tierReached(state, config))
    throw new GameRuleError('locked', 'You have not reached that tier yet.')
  if (track === 'premium' && !state.idle.hasPass)
    throw new GameRuleError('no-pass', 'The premium track needs the League Pass.')

  const claimed = track === 'free' ? state.pass.claimedFree : state.pass.claimedPremium
  if (claimed.includes(tier))
    throw new GameRuleError('claimed', 'You have already claimed that tier.')
  const reward = track === 'free' ? config.pass.free[tier - 1] : config.pass.premium[tier - 1]
  if (!reward)
    throw new GameRuleError('no-reward', 'There is no reward on that tier.')

  const marked = { ...state, pass: { ...state.pass, [track === 'free' ? 'claimedFree' : 'claimedPremium']: [...claimed, tier] } }
  const paid = grantReward(marked, reward, 'pass', `${track}-${tier}`)
  return { state: paid.state, ledger: paid.ledger, extra: { reward } }
}

/** Pays the reward for a finished album set, once. */
export function claimAlbumSet(ctx: FlowContext, setId: string): FlowResult<{ reward: Reward }> {
  const { state, config } = ctx
  const set = albumSets(ctx.catalogue, config).find(entry => entry.id === setId)
  if (!set)
    throw new GameRuleError('no-set', 'There is no such set.')
  if (state.album.claimed.includes(setId))
    throw new GameRuleError('claimed', 'You have already claimed that set.')
  if (!isSetComplete(set, state.album.collected))
    throw new GameRuleError('unfinished', 'That set is not finished yet.')

  const marked = { ...state, album: { ...state.album, claimed: [...state.album.claimed, setId] } }
  const paid = grantReward(marked, config.album.reward, 'album', setId)
  return { state: paid.state, ledger: paid.ledger, extra: { reward: config.album.reward } }
}

/**
 * The welcome gift for saving the club to an account (`onboarding.accountBonus`), once per club. The api only lets a
 * signed-up player (never a guest) take it, so an account is what it pays for.
 */
export function claimAccountBonus(ctx: FlowContext): FlowResult<{ rewards: Reward[] }> {
  if (ctx.state.accountBonusClaimed)
    throw new GameRuleError('account-bonus-claimed', 'You have had your welcome gift.')
  const rewards = ctx.config.onboarding.accountBonus
  let state = { ...ctx.state, accountBonusClaimed: true }
  const ledger: LedgerEntry[] = []
  for (const reward of rewards) {
    const paid = grantReward(state, reward, 'account-bonus', 'sign-up')
    state = paid.state
    ledger.push(...paid.ledger)
  }
  return { state, ledger, extra: { rewards } }
}
