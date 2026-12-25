import type { Part, Save, SkillId, Village } from '../rules/types'
import { stillToPrint } from '../rules/jobs'
import data from './lens-pieces.json'

/**
 * The lens gear, a piece at a time. Each of the eight uses one thing you have learnt, in the order you learnt them, and the
 * last asks for nothing at all: you just put it in. No skill comes up twice, so its way up, its drawing and its board of
 * pegs are written with the part, like anybody else’s.
 */

/** The plastic, like the first morning, or a skill, or nothing. */
export type PieceUses = 'plastic' | SkillId | null

export const lensPieces = data as PieceUses[]

/** What a piece asks for, counted from one. */
export function pieceUses(piece: number): PieceUses {
  return lensPieces[piece - 1] ?? null
}

/** Which piece the next print is, from one. The ones already in, and the ones on their way, come before it. */
export function pieceToMake(village: Village, save: Save, part: Part): number {
  const pieces = part.pieces ?? 1
  return Math.min(pieces, pieces - stillToPrint(village, save, part.id) + 1)
}
