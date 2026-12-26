import type { Bit, Tub } from '@ld/little-fixing-core'

/** What was in the tubs when you last said “Not now”. It is all still there when you come back, until the game is shut. */
let left: { ten: string, into: readonly Tub[] } | null = null

const nameOf = (ten: readonly Bit[]) => ten.map(({ id }) => id).join()

export function leaveIn(ten: readonly Bit[], into: readonly Tub[]) {
  left = { ten: nameOf(ten), into }
}

export const stillIn = (ten: readonly Bit[]): readonly Tub[] => left?.ten === nameOf(ten) ? left.into : []
