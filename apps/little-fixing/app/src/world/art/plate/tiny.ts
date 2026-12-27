import type { Block } from '@ld/little-fixing-core'
import type { MadeIn } from '../mat/plastics'
import type { Brush } from '../paint'
import { stuffOf } from '../mat/plastics'
import { box } from '../paint'

/** A whole plateful, as small as it is on a printer across the room: how high it stands along each column, seen from in front. */

const START = 'plate'
/** Pixels up for each square. Four squares high is as much as there is room for under the lid. */
const UP = 3

/** What a plateful goes by, in the place of the one thing there usually is: “plate.PLA.22010”. Two that look the same from here are the same. */
export function platefulKey(size: number, madeIn: MadeIn, things: readonly { x: number, block: Block }[]): string {
  const columns = Array.from({ length: size }, (_, column) => Math.max(0, ...things.filter(({ x, block }) => x <= column && column < x + block[0]).map(({ block }) => block[2])))
  return [START, madeIn, columns.join('')].join('.')
}

interface Plateful { madeIn: MadeIn, columns: number[] }

/** Null for anything that is one thing by itself. */
export function platefulFrom(key: string): Plateful | null {
  const [start, madeIn, columns = ''] = key.split('.')
  return start === START ? { madeIn: madeIn as MadeIn, columns: [...columns].map(Number) } : null
}

/** How many rows of it are there, when this much of it is done, from 0 to 1. */
export const rowsOfPlateful = ({ columns }: Plateful, done: number): number => Math.round(done * UP * Math.max(...columns))

/** All of it comes up together. `left` and `wide` are the bed it is on, and `foot` is the row under it. */
export function paintPlateful(brush: Brush, { madeIn, columns }: Plateful, rows: number, left: number, wide: number, foot: number) {
  const [lit, face, shade] = stuffOf(madeIn)
  const across = Math.floor(wide / columns.length)
  const from = left + Math.floor((wide - across * columns.length) / 2)
  columns.forEach((squares, column) => {
    const high = Math.min(squares * UP, rows)
    if (high === 0)
      return
    const x = from + column * across
    box(brush, face, x, foot - high, across, high)
    box(brush, lit, x, foot - high, across, 1)
    // A line down the side of anything that stands over what is next to it.
    if ((columns[column + 1] ?? 0) < squares)
      box(brush, shade, x + across - 1, foot - high + 1, 1, high - 1)
  })
}
