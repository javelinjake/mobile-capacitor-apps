import type { Part, Save, SkillId, Village } from '../rules/types'
import { stillToPrint } from '../rules/jobs'
import data from './lens-pieces.json'

/**
 * The lens gear, a piece at a time. Each of the eight uses one thing you have learnt, in the order you learnt them, and the
 * last asks for nothing at all: you just put it in.
 */

export interface Piece extends Pick<Part, 'count' | 'fit' | 'block' | 'way' | 'shape' | 'gears'> {
  /** The plastic, like the first morning, or a skill, or nothing. */
  uses: 'plastic' | SkillId | null
}

export const lensPieces = data as Piece[]

/** Which piece the next print is, from one. The ones already in, and the ones on their way, come before it. */
export function pieceToMake(village: Village, save: Save, part: Part): number {
  const pieces = part.pieces ?? 1
  return Math.min(pieces, pieces - stillToPrint(village, save, part.id) + 1)
}

/** What a piece asks for: the plastic, a skill or nothing. Counted from one, and only for a part that comes in pieces. */
export function pieceUses(piece: number): Piece['uses'] {
  return lensPieces[piece - 1]?.uses ?? null
}

/**
 * The part as this piece of it asks to be made, so that the bench plays it like any other: one skill at most, and only the
 * facts that skill needs. A part that comes whole is given back as it is.
 */
export function asPiece(part: Part, piece: number): Part {
  if (!part.pieces)
    return part
  const { uses = null, ...facts } = lensPieces[piece - 1] ?? {}
  return { ...part, ...facts, skills: uses === null || uses === 'plastic' ? [] : [uses] }
}
