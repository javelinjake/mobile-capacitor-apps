import type { Save } from '@ld/little-fixing-core'
import type { SoundName } from '@/lib/sound'
import type { Brush } from '@/world/art/paint'

/** The whole screen, in art pixels. */
export interface View { width: number, height: number }

/** One moment of a village’s last scene. */
export interface FinaleMoment {
  /** Which of the lines is up, counted from 0, and the name of the picture it is said over. */
  line: number
  shot: string
  /** Seconds since this line came up, and since the scene began. */
  since: number
  now: number
  /** Nothing may move by itself. */
  isCalm: boolean
}

export type DrawFinale = (brush: Brush, moment: FinaleMoment) => void

/** Everything the app needs for a village’s last scene. The words, and the order of the pictures, are the story’s. */
export interface VillageFinale {
  /** What is in each picture, for anybody who cannot see it, by the name the story gives it. */
  seen: Record<string, string>
  /** What is heard as a line comes up over one of them. */
  heard: Partial<Record<string, SoundName>>
  /** What the button says when it is over. */
  over: string
  /** Gets everything ready for a screen this size. What comes back paints one moment. */
  setUp: (view: View, save: Save) => DrawFinale
  /** The biggest screen it can fill, in art pixels. */
  most: View
}

/** Art pixels at the bottom of the screen that the words are over. */
export const wordsRoom = ({ width, height }: View) => Math.round(height * (height > width ? 0.24 : 0.36))
