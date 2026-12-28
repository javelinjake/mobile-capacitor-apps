import type { Direction, Line, RoomId, Save, Tile, Village } from '@ld/little-fixing-core'
import type { Kept } from './kept'
import type { AppPage } from './pages'

/** What React draws. A new object only when something in it has changed. */
export interface Shown {
  save: Save
  room: RoomId
  at: Tile
  facing: Direction
  line: Line | null
  /** What A will do, or null when there is nothing in front of you. */
  hint: string | null
  goal: string
  /** The job you asked to be shown the way to. */
  following: string | null
  page: AppPage | null
  isSitting: boolean
  isRiding: boolean
  /** You are on the ferry, or waiting for it, or in the cable car: what that sounds like. */
  crossing: 'oar' | 'winding' | 'cable-car' | null
  /** Where you are and what is round you, for a screen reader. Only when you have stopped. */
  around: string
}

export interface SessionOptions {
  village: Village
  /** The dice for how soon a wrong plastic cracks, from 0 up to 1. */
  roll: () => number
  /** Village minutes to a second, as a share of the usual: half for "Longer days". */
  pace?: () => number
  /** "Always show the way": footprints to whatever is next, all the time. */
  isLed?: () => boolean
  /** Steady lights: you get to the other side of a pond without seeing any of it go by. */
  isCalm?: () => boolean
  /** Steady hands: the cable car needs nobody to step from side to side in time. */
  hasSteadyHands?: () => boolean
  /** Opens on the title page, and nothing happens in the village until you leave it. */
  isOnTitle?: boolean
  /** A part has just gone in: the click and the buzz. */
  onFit: (part: string) => void
  /** Something worth not losing has happened. */
  onKeep?: (kept: Kept) => void
}
