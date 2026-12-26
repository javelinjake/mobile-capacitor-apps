import type { Tub } from '@ld/little-fixing-core'
import { beachRules, bitWords, sortedSaying, woundSaying } from '@ld/little-fixing-core'

const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

export interface OnTheBelt {
  /** The bit in front of you. */
  bit: string
  isTurned: boolean
  /** The one before it, and where you put it. */
  last: { bit: string, tub: Tub } | null
}

const tubOf = new Map(beachRules.bits.map(({ id, tub }) => [id, tub]))

/** What it is, once you have turned it over. Until then, only what it looks like from here. */
export function sayingFor({ bit, isTurned, last }: OnTheBelt): string {
  const { looks, turned } = bitWords[bit]!
  if (isTurned)
    return turned
  return last
    ? `${sortedSaying(last.bit, tubOf.get(last.bit) === last.tub)} Next, ${looks}.`
    : `${capital(looks)}. Drag it to a tub, or press one. Not sure? Turn it over.`
}

export const WINDING = 'Into the pot. It melts, it comes out of a small hole, and round it goes.'

const ALL = beachRules.bits.map(({ id }) => id)

/** The longest thing the page will ever say, so that room can be kept for it. */
export const LONGEST: string = [
  WINDING,
  ...ALL.flatMap(bit => [
    sayingFor({ bit, isTurned: true, last: null }),
    sayingFor({ bit, isTurned: false, last: null }),
    ...ALL.map(last => sayingFor({ bit, isTurned: false, last: { bit: last, tub: tubOf.get(last) === 'tops' ? 'rope' : 'tops' } })),
  ]),
  ...Array.from({ length: 11 }, (_, right) => woundSaying(right, right >= beachRules.rightForEven)),
].reduce((longest, words) => words.length > longest.length ? words : longest)
