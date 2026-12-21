import type { NotificationType, SigningBand, Topic } from './config'
import type { MissView } from './misses'
import type { PanicReason } from './play'
import type { StoryCard } from './story-cards'

// What the api answers and what the app sends. The live client and the mock both return exactly these, so the screens
// never know which one they are talking to. Every response carries the server's `now` for the app's clock.

export type DayStatus = 'not-started' | 'in-progress' | 'finished'

export interface ServedQuestion {
  index: number
  prompt: string
  topic: Topic
  /** The role the answer must have, or `any`. */
  answerType: string
  servedAt: number
  /** When the answer clock runs out (without the server's allowance for slow connections). */
  endsAt: number
}

export interface SigningView {
  index: number
  prompt: string
  person: { id: string, name: string } | null
  band: SigningBand
  fee: number
  /** Percentage of players who gave this answer, rounded; null for a panic buy. */
  sharePercent: number | null
  panic: PanicReason | null
  /** What kind of miss a panic buy was, with its tag and joke. Null for a valid answer. */
  miss: MissView | null
}

export interface LeagueToday {
  id: string
  name: string
  members: number
  played: number
  /** Played markers in table order, for the squares on Home: true when that member has finished. */
  playedFlags: boolean[]
  myRank: number | null
}

export interface TodayResponse {
  now: number
  day: string
  /** When the window shuts (midnight UK). */
  closesAt: number
  status: DayStatus
  questionsPerDay: number
  /** The question on screen, when one is open. */
  current: ServedQuestion | null
  signings: SigningView[]
  totalSpend: number
  leagues: LeagueToday[]
  /** "Rich has played", newest first, across the player's leagues. */
  latest: string[]
  profile: ProfileView
}

export interface NextResponse {
  now: number
  /** The game day this question belongs to. Send it back with the answer: a game started before midnight runs on. */
  day: string
  question: ServedQuestion
}

export interface AnswerRequest {
  day: string
  index: number
  /** The person picked from the suggestions; null to give up on the question. */
  personId: string | null
  /**
   * With `personId: null`: the player chose to skip ("let the intern sign"), a panic buy of its own. Without it a
   * null pick is the clock running out, as it was before skips existed.
   */
  skipped?: true
}

export interface AnswerResponse {
  now: number
  signing: SigningView
  totalSpend: number
  finished: boolean
}

export interface SummaryResponse {
  now: number
  day: string
  finished: boolean
  signings: SigningView[]
  totalSpend: number
  panicBuys: number
  /** Share of today's other players who spent more. Null until there is anyone to compare with. */
  percentBeaten: number | null
}

/**
 * A closed day in the Past days list. `played`: the player's real game that day, which counted. `past-played`: played
 * late as a past day, which counts for nothing. `started`: a past day begun and not finished. `open`: can be played.
 * `repeat` (its questions are in a day still being played, or in a newer day of the list) and `unavailable` (no
 * content) cannot be played; the api and the mock leave them out of the list (`pastDaysShown`).
 */
export type PastDayStatus = 'open' | 'started' | 'played' | 'past-played' | 'repeat' | 'unavailable'

export interface PastDayEntry {
  day: string
  status: PastDayStatus
  /** The total of a played day, or what a started one has spent so far. Null for a day not started. */
  totalSpend: number | null
}

export interface PastDaysResponse {
  now: number
  /** Today's game day. The list is the closed days before it, newest first. */
  day: string
  days: PastDayEntry[]
}

/**
 * What `/quiz/past/next` and `/quiz/past/summary` are sent: which past day. They answer with `NextResponse` and
 * `SummaryResponse`; `/quiz/past/answer` takes an `AnswerRequest` and answers with an `AnswerResponse`.
 */
export interface PastDayRequest {
  day: string
}

export interface AnswerListEntry {
  personId: string
  name: string
  fee: number
  band: SigningBand
  /** The answer the caller signed. */
  mine: boolean
  /** How many players signed it today, the caller included. */
  pickedToday: number
}

export interface AnswersResponse {
  now: number
  day: string
  index: number
  prompt: string
  /** Every valid answer with the fee it signs for, cheapest first. */
  answers: AnswerListEntry[]
}

export interface LeagueSummary {
  id: string
  name: string
  members: number
  played: number
  myRank: number | null
  isAdmin: boolean
  inviteCode: string
}

export interface LeaguesResponse { now: number, leagues: LeagueSummary[] }

export interface LeaguePreview {
  id: string
  name: string
  members: number
  full: boolean
  alreadyIn: boolean
}

export interface TableRow {
  userId: string
  name: string
  isMe: boolean
  rank: number | null
  /** Null for a member yet to play today (today view). */
  spend: number | null
  panicBuys: number
  played: boolean
  /** Week view only. */
  daysMissed?: number
  /** Whether the caller may nudge them now. */
  canNudge: boolean
}

/**
 * What happened to a nudge. `delivered`: it reached their phone. `no-phone`: sent, but they have no phone set up for
 * notifications, so it will not show. Neither of those can be sent again today. `quiet`: their quiet hours, and
 * `switched-off`: they turned nudges off; both leave the nudge unused, to try later. `unavailable`: notifications
 * are not set up on this server.
 */
export type NudgeOutcome = 'delivered' | 'no-phone' | 'quiet' | 'switched-off' | 'unavailable'

export interface NudgeResponse {
  /** Whether today's nudge to them is now used up. */
  nudged: boolean
  outcome: NudgeOutcome
}

export interface LeagueMemberView {
  userId: string
  name: string
  isMe: boolean
  isAdmin: boolean
}

export interface TableResponse {
  now: number
  /** When today's five close (epoch ms, server clock). Compare it with `now`, never with the device's clock. */
  closesAt: number
  league: LeagueSummary
  view: 'today' | 'week'
  day: string
  week: string
  rows: TableRow[]
  members: LeagueMemberView[]
}

export interface RevealCell {
  /** Who was signed, as in the answer list (`AnswerListEntry.personId`); null when nobody was picked. */
  personId: string | null
  /** The short name shown in the grid ("Kane"), or "No answer". */
  name: string
  fee: number
  band: SigningBand
  panic: PanicReason | null
  /** The miss as the league sees it: a `joint-bid` when mates made the same wrong pick. */
  miss: MissView | null
  reactions: Array<{ emoji: string, count: number, mine: boolean }>
  signingId: string
}

export interface RevealResponse {
  now: number
  day: string
  league: { id: string, name: string, members: number }
  /** False while the caller has not finished: everything else is then empty. */
  unlocked: boolean
  complete: boolean
  members: Array<{ userId: string, name: string, isMe: boolean, finished: boolean, totalSpend: number | null }>
  questions: Array<{ index: number, prompt: string, cells: Record<string, RevealCell | null> }>
  cards: StoryCard[]
  reactions: string[]
}

export interface ProfileView {
  name: string | null
  /** Stats across every day played. */
  daysPlayed: number
  averageSpend: number | null
  bestDay: number | null
  freeTransfers: number
  topics: Array<{ topic: Topic, averageFee: number, questions: number }>
}

export interface ProfileUpdate {
  name?: string
  /** The device's time zone, for notifications. */
  timeZone?: string
}

export type { NotificationType }
