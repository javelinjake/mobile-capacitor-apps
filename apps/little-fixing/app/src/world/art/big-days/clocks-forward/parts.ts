import type { clocksGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { wordsWide, write } from '../../kit/letters'
import { line, roundThing } from '../../kit/shapes'
import { box, CREAM, outlined, PLUM } from '../../paint'

/** What the ten clocks have between them: how each is asked to look, large letters, the winding key, and Arthur’s label. */

/** One clock, close to. All of them fit in this, with its middle where they are told. */
export const CLOSE_UP = { width: 132, height: 92 }

/** Where a finger has to come down to do something to it, from the middle of the close-up. */
export interface Spot { move: string, x: number, y: number, width: number, height: number }

/** What a close-up is painted from. `at` is how far each thing that moves has got, a little behind where the toy says it is. */
export interface ClockShown {
  toy: clocksGame.Toy
  /** What time it really is. */
  minute: number
  at: Readonly<Record<Moving, number>>
  /** The key is the one that you printed. The other sort has been round Arthur’s neck. */
  isYours: boolean
}

/** Four things to move, which each clock uses as it likes, and a jump for when something happens. */
export type Moving = 'one' | 'two' | 'three' | 'four' | 'jump'

export interface CloseUp {
  paint: (brush: Brush, x: number, y: number, shown: ClockShown) => void
  spots?: (toy: clocksGame.Toy) => Spot[]
}

/** Words on a sign, with pixels as big as you like. */
export function writeBig(brush: Brush, words: string, x: number, y: number, colour: string, times = 2) {
  brush.save()
  brush.translate(x, y)
  brush.scale(times, times)
  write(brush, words, 0, 0, colour)
  brush.restore()
}

export const bigWide = (words: string, times = 2) => wordsWide(words) * times

/** Written in the middle of `x`. */
export const writeBigMiddle = (brush: Brush, words: string, x: number, y: number, colour: string, times = 2) => writeBig(brush, words, x - Math.floor(bigWide(words, times) / 2), y, colour, times)

/** The time on a board or a cooker: “10:05”, with no am or pm about it. */
export const digits = (minute: number) => `${Math.floor(minute / 60 + 11) % 12 + 1}:${String(Math.floor(minute) % 60).padStart(2, '0')}`

/** A point some of the way round a circle, from the top. */
export function round(x: number, y: number, turn: number, reach: number) {
  const angle = turn * Math.PI * 2
  return { x: Math.round(x + Math.sin(angle) * reach), y: Math.round(y - Math.cos(angle) * reach) }
}

/** The winding key, side on: two wings, and a stalk going to the right. 24 by 13. Arthur’s has its string on. */
export function paintKey(brush: Brush, x: number, y: number, isYours: boolean) {
  const [main, light, dark] = isYours ? ['#E8604E', '#F78E7C', '#B23F3A'] : ['#EBCB7A', '#FFE09A', '#B98F3E']
  if (!isYours) {
    line(brush, PLUM, x + 2, y + 5, x - 6, y - 4)
    line(brush, PLUM, x + 2, y + 7, x - 8, y + 2)
    line(brush, PLUM, x - 6, y - 4, x - 8, y + 2)
  }
  outlined(brush, main, x + 9, y + 4, 15, 5)
  box(brush, light, x + 10, y + 5, 12, 1)
  outlined(brush, main, x + 18, y + 7, 5, 5)
  for (const wing of [0, 6]) {
    roundThing(brush, main, x, y + wing, 12, 7)
    box(brush, light, x + 3, y + wing + 1, 6, 1)
    box(brush, dark, x + 3, y + wing + 5, 6, 1)
    box(brush, PLUM, x + 4, y + wing + 3, 3, 1)
  }
}

/** One of Arthur’s luggage labels, with its string going up. A tick once it has been seen to. 13 by 16. */
export function paintLabel(brush: Brush, x: number, y: number, isDone: boolean) {
  box(brush, PLUM, x + 6, y, 1, 4)
  outlined(brush, isDone ? '#B8E6B0' : CREAM, x, y + 4, 13, 12)
  box(brush, isDone ? '#7FBF7E' : '#D8C9AC', x + 1, y + 14, 11, 1)
  box(brush, PLUM, x + 6, y + 5, 1, 1)
  if (isDone) {
    for (const [across, down] of [[3, 10], [4, 11], [5, 12], [6, 11], [7, 10], [8, 9], [9, 8]] as const)
      box(brush, '#2F8A57', x + across, y + down, 1, 2)
    return
  }
  for (const [across, wide] of [[3, 7], [3, 5]] as const)
    box(brush, '#6B5F8C', x + across, y + (wide === 7 ? 8 : 11), wide, 1)
}
