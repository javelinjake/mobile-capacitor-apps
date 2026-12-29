import type { Move } from '../day/types'
import { moveListSchema } from '../save/schemas'

/**
 * A Sunday as a short piece of text: `v v p3.4 a4.1.9.5 t2.0`. It is what the phone sends and what the server keeps, so a
 * whole day is under a kilobyte.
 */

function write(move: Move): string {
  switch (move.kind) {
    case 'van':
      return 'v'
    case 'put':
      return `p${move.from}.${move.to}`
    case 'scrap':
      return `s${move.at}`
    case 'take':
      return `t${move.at}.${move.place}`
    case 'ask':
      return `a${move.at}.${move.place}.${move.price}`
  }
}

/** The longest text that could be a real Sunday. */
const LONGEST = 30_000
const WRITTEN = /^(?:v|p\d+\.\d+|s\d+|t\d+\.\d|a\d+\.\d\.\d+(?:\.\d)?)$/

function read(text: string): unknown {
  if (!WRITTEN.test(text))
    return null
  const [first, second, ...price] = text.slice(1).split('.')
  switch (text[0]) {
    case 'v':
      return { kind: 'van' }
    case 'p':
      return { kind: 'put', from: Number(first), to: Number(second) }
    case 's':
      return { kind: 'scrap', at: Number(first) }
    case 't':
      return { kind: 'take', at: Number(first), place: Number(second) }
    default:
      return { kind: 'ask', at: Number(first), place: Number(second), price: Number(price.join('.')) }
  }
}

export const writeMoves = (moves: readonly Move[]) => moves.map(write).join(' ')

/** Reads a Sunday sent by a phone. Null if it is not one. */
export function readMoves(written: unknown): readonly Move[] | null {
  if (typeof written !== 'string' || written.length > LONGEST)
    return null
  const parsed = moveListSchema.safeParse(written === '' ? [] : written.split(' ').map(read))
  return parsed.success ? parsed.data : null
}
