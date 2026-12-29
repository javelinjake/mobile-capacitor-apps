import { USUAL } from '../numbers'

/** Six lines of six. Two of anything make the next one along, and nothing comes after the sixth. */

export type LineId = 'tea' | 'light' | 'time' | 'seat' | 'sound' | 'art'

export interface Line {
  id: LineId
  name: string
  /** What the Sunday fair calls it, in the middle of a sentence. */
  asTheme: string
  items: readonly string[]
}

export const LINES: readonly Line[] = [
  { id: 'tea', name: 'Tea things', asTheme: 'teacups', items: ['Teaspoon', 'Teacup', 'Milk jug', 'Teapot', 'Tea set', 'Silver service'] },
  { id: 'light', name: 'Lights', asTheme: 'candles', items: ['Candle', 'Candlestick', 'Lantern', 'Table lamp', 'Standard lamp', 'Chandelier'] },
  { id: 'time', name: 'Clocks', asTheme: 'clocks', items: ['Loose cog', 'Wristwatch', 'Alarm clock', 'Carriage clock', 'Mantel clock', 'Grandfather clock'] },
  { id: 'seat', name: 'Seats', asTheme: 'chairs', items: ['Cushion', 'Stool', 'Kitchen chair', 'Rocking chair', 'Armchair', 'Chaise longue'] },
  { id: 'sound', name: 'Music', asTheme: 'music', items: ['Whistle', 'Mouth organ', 'Radio', 'Accordion', 'Gramophone', 'Jukebox'] },
  { id: 'art', name: 'Pictures', asTheme: 'pictures', items: ['Postcard', 'Photo frame', 'Box camera', 'Seascape', 'Portrait', 'Lost masterpiece'] },
]

export const LAST_STEP = USUAL.length - 1

/** A kind of thing: which line it is in, and how far along. Both count from 0. */
export interface Thing { line: number, step: number }

/** One on the stall. No two that day have the same id. */
export interface Held extends Thing { id: number }

export const isSame = (a: Thing, b: Thing) => a.line === b.line && a.step === b.step

/** Two of these make something. */
export const canPair = (a: Thing, b: Thing) => isSame(a, b) && a.step < LAST_STEP

export const nameOf = ({ line, step }: Thing) => LINES[line]!.items[step]!

export const usualPrice = ({ step }: Thing) => USUAL[step]!

/** What each kind of thing is filed under in the save, such as `tea-3`. */
export type ThingKey = `${LineId}-${number}`

export const keyOf = ({ line, step }: Thing): ThingKey => `${LINES[line]!.id}-${step}`

/** All 36, a line at a time. */
export const THINGS: readonly Thing[] = LINES.flatMap((_, line) => USUAL.map((_, step) => ({ line, step })))
