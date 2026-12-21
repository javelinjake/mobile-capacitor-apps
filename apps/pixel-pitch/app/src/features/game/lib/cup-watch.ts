import type { FixtureResult, Reward, TieSide } from '@ld/pixel-pitch-core'
import { create } from 'zustand'

/** The All-Comers Cup's own page. */
export const ALL_COMERS_PAGE = '/cup/all-comers'

/** The side a cup tie was against, as the app knows it: its name and rating, and the side it played if known. */
export interface CupSideSeen extends TieSide {
  club?: { crest: number, kitPrimary: string, kitSecondary: string }
}

/** A cup tie just played, to be watched: the match as a fixture the replay can tell, and what came of it. */
export interface CupWatch {
  fixture: FixtureResult
  /** The tie's saved report (its fixture key), for full time. */
  reportId: string
  /** The line over the scoreboard: the cup and the round. */
  label: string
  opponent: CupSideSeen
  /** What the tie means, shown under the score at full time. */
  headline: string
  detail?: string
  rewards: Reward[]
  /** Where Continue goes, and what it says: back to the cup, or on to a shoot-out. */
  next: { to: string, label: string }
}

/**
 * The tie being watched. Only the screen's own state: the result is already the server's, so leaving the page loses
 * nothing (the cup shows it), and nothing here is kept on the device.
 */
export const useCupWatch = create<{ watch: CupWatch | null, show: (watch: CupWatch) => void, clear: () => void }>(set => ({
  watch: null,
  show: watch => set({ watch }),
  clear: () => set({ watch: null }),
}))
