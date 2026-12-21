import type { Chance, ClubState, FixtureResult, LedgerEntry, TieNews, WelcomeBackEvent } from '@ld/pixel-pitch-core'

/** What the catch-up before an action did: its matches, news and payments, and the cup ties it played or decided. */
export interface CaughtUp {
  fixtures: FixtureResult[]
  /** The live moment the catch-up let run out, if it did. */
  expired?: Chance | null
  events: WelcomeBackEvent[]
  ledger?: LedgerEntry[]
  ties?: TieNews[]
  /** The trophy cabinet before the catch-up, so a trophy it won is credited to the side that won it. */
  trophiesBefore?: ClubState['trophies']
}
