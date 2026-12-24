import type { Scoop } from '../tide/types'
import { LONG, SAND, SCOOPS, WIDE } from '../tide/numbers'
import { SHORE } from './scoops'

/**
 * Scoops as a short piece of text, for saves and links. Each is 39 bits: pile or dig, then its two ends in whole units.
 * Ten of them are 65 letters. The letters are the ones a web address can hold as they are.
 */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const BITS = { dig: 1, x: 9, y: 10 }
const SCOOP_BITS = BITS.dig + 2 * (BITS.x + BITS.y)
const LETTER_BITS = 6

const toBits = (value: number, bits: number) => value.toString(2).padStart(bits, '0')

export function writeScoops(scoops: readonly Scoop[]): string {
  const bits = scoops.map(({ dig, x1, y1, x2, y2 }) => [toBits(dig ? 1 : 0, BITS.dig), toBits(x1, BITS.x), toBits(y1, BITS.y), toBits(x2, BITS.x), toBits(y2, BITS.y)].join('')).join('')
  return (bits.match(/.{1,6}/g) ?? []).map(part => LETTERS[Number.parseInt(part.padEnd(LETTER_BITS, '0'), 2)]).join('')
}

function isAllowed({ x1, y1, x2, y2 }: Scoop): boolean {
  const inPlace = [x1, x2].every(x => x <= WIDE) && [y1, y2].every(y => y >= SHORE && y <= LONG)
  return inPlace && Math.hypot(x2 - x1, y2 - y1) <= SAND.longest
}

/** Reads them back. Nothing for text that is not scoops, or holds one the game would never have made. */
export function readScoops(code: string): Scoop[] | undefined {
  const values = Array.from(code, letter => LETTERS.indexOf(letter))
  if (values.includes(-1))
    return undefined
  const bits = values.map(value => toBits(value, LETTER_BITS)).join('')
  const count = Math.floor(bits.length / SCOOP_BITS)
  if (count > SCOOPS || code.length !== Math.ceil(count * SCOOP_BITS / LETTER_BITS))
    return undefined
  const scoops = Array.from({ length: count }, (_, index): Scoop => {
    let at = index * SCOOP_BITS
    const take = (size: number) => {
      at += size
      return Number.parseInt(bits.slice(at - size, at), 2)
    }
    return { dig: take(BITS.dig) === 1, x1: take(BITS.x), y1: take(BITS.y), x2: take(BITS.x), y2: take(BITS.y) }
  })
  return scoops.every(isAllowed) ? scoops : undefined
}
