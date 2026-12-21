import { isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'
import { preferenceStorage } from '@/lib/platform/storage'

/**
 * Everything the game records, in one place. These are what the soft launch is read from: where new players drop
 * out of the first session, how often they come back, and what they look at and buy in the shop. Nothing is sent
 * until the player agrees, and nothing names them: events are linked to the account id only.
 */
export interface GameEvents {
  session_started: undefined
  club_founded: undefined
  quest_step_claimed: { step: string, index: number }
  pack_opened: { source: string }
  match_viewed: { no: number }
  /** Full time from a saved report: its headline, and whether it had a moment to show. */
  full_time_viewed: { headline: string, featured: boolean }
  /** A highlight opened at full time: the featured still, the reel, every moment or one on the timeline. */
  highlight_played: { from: 'featured' | 'reel' | 'all' | 'timeline' | 'live' | 'automatic' | 'commentary' }
  highlight_control: { action: 'completed' | 'repeat' | 'select' }
  match_favourite: { pinned: boolean }
  squad_changed: { formation: string }
  request_signed: { kind: string }
  project_completed: { count: number }
  /** The one suggestion at full time, taken. */
  full_time_action: { action: string }
  arcade_played: { cabinet: string, paid: boolean }
  shop_viewed: { from: string }
  purchase_started: { product: string }
  purchase_completed: { product: string }
  purchase_cancelled: { product: string }
  gems_spent: { on: string, amount: number }
  pass_tier_claimed: { track: string, tier: number }
  signing_chosen: undefined
  /** Rewarded ads: offered, chosen, paid or failed, by reward. `via` is an ad, the League Pass, or the playtest's pretend ad. */
  ad_offer_shown: { reward: string }
  ad_started: { reward: string, via: string }
  ad_rewarded: { reward: string, via: string }
  ad_failed: { reward: string, reason: string }
  /** The first match (the friendly): how it was watched to the end. */
  debut_finished: { skipped: boolean }
  /** An arcade or challenge game played to the end. `medal` is the best medal the score reaches, or `none`. */
  arcade_finished: { cabinet: string, score: number, medal: string }
  /** A play that was left part-way and picked up again, rather than paid for twice. */
  arcade_resumed: { cabinet: string }
  big_chance_played: { scored: boolean }
  promoted: { tier: number }
  /** A league match kicked off by the player: free in the opening run, or brought forward with gems. */
  kickoff_now: { free: boolean, fixture: number }
  welcome_back_shown: { awayHours: number, gift: boolean }
  /** The login streak: a day claimed, a broken streak kept (`via` gems, pass or ad), or started again at day 1. */
  streak_claimed: { day: number }
  streak_saved: { via: string, streak: number }
  streak_restarted: { lost: number }
  /** The "turn on alerts" card: shown, then what the player and the phone answered. */
  alerts_prompt_shown: undefined
  alerts_prompt_answered: { answer: string }
  /** The shop: a purchase the store is still waiting on, one that failed, one the server has paid, and restore. */
  purchase_pending: { product: string }
  purchase_failed: { product: string, reason: string }
  purchase_paid: { product: string }
  purchases_restored: undefined
  starter_offer_shown: { from: string }
  cloud_save_started: { from: string }
  /** One-tap Google or Apple sign-in: `linked` when it saved a guest club. `reason` is a category, never a message. */
  social_sign_in: { provider: string, from: string, linked: boolean }
  social_sign_in_failed: { provider: string, from: string, reason: string }
  super_go_finished: { cabinet: string, score: number, counted: boolean }
  clash_go_finished: { cabinet: string, score: number, counted: boolean }
  // Crews: who joins and leaves, and how the weekly games are played. Never a crew's or a player's name.
  crew_joined: { members: number }
  crew_left: Record<string, never>
  clash_reveal_opened: { kind: string }
  clash_reply_changed: { kind: string }
  clash_duel_played: { kind: string, result: string }
  super_entry_reached: { mark: number }
  crew_chest_opened: { mode: string }
  crew_shout_posted: { shout: string }
  crew_reported: { reason: string }
  cup_tie_played: { cup: string, round: number, result: string }
  cup_shootout_finished: { for: number, against: number, won: boolean }
  all_comers_entered: { rule: string }
  all_comers_played: { result: string, wins: number }
  /** The Gauntlet: how long people stay, how many moments are taken, and where each ladder stops them. */
  gauntlet_opened: { ladder: string }
  gauntlet_autoplay_started: { ladder: string, rung: number, again: boolean }
  gauntlet_autoplay_stopped: { ladder: string, rung: number, reason: string }
  gauntlet_match_finished: { ladder: string, rung: number, result: string, moment: string }
  gauntlet_rung_cleared: { ladder: string, rung: number }
  gauntlet_stuck_shown: { ladder: string, rung: number }
}

/**
 * One telemetry for the app: product analytics (PostHog) and crash reports (Sentry), each a separate choice and each
 * off until the person turns it on (`createAppTelemetry`). Crash reports need a Sentry DSN (public) in a production
 * build, analytics a PostHog project key (public); without one, Settings shows nothing for it and no SDK loads.
 */
export const {
  telemetry,
  crashReportsAvailable,
  analyticsAvailable,
  start: startTelemetry,
  setAnalyticsConsent,
  setCrashReports,
  crashReportsOn,
} = createAppTelemetry<GameEvents>({
  storage: preferenceStorage,
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
