import type { PartDefinition } from '@ld/brick-car-core'
import type { Piece } from './primitives'
import { BODY_SHAPES } from './body-shapes'
import { DETAIL_SHAPES } from './detail-shapes'
import { P, S, turned } from './primitives'

export type { Piece, Slot } from './primitives'

const cache = new Map<string, readonly Piece[]>()

/** A part's picture in its own frame, without its studs. Drawn once per kind of part and kept. */
export function shapeOf(definition: PartDefinition): readonly Piece[] {
  let pieces = cache.get(definition.id)
  if (!pieces) {
    const draw = BODY_SHAPES[definition.shape] ?? DETAIL_SHAPES[definition.shape] ?? BODY_SHAPES.box!
    pieces = draw(definition)
    cache.set(definition.id, pieces)
  }
  return pieces
}

export const STUD_RADIUS = S * 0.3
const STUD_HEIGHT = P * 0.5

/** One stud, standing on the origin. */
export const STUD_PIECE: Piece = turned('body', [[STUD_RADIUS, 0], [STUD_RADIUS, STUD_HEIGHT - 0.003], [STUD_RADIUS - 0.003, STUD_HEIGHT], [0, STUD_HEIGHT]], [0, 0, 0], 'y', 12)
