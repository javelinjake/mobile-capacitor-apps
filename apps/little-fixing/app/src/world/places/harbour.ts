import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from './types'
import { HARBOUR_PICTURE, paintHarbour, paintHarbourLit } from '../art/harbour/ground'
import { chandlery } from './chandlery'
import { harbourGlows, harbourSprites } from './harbour-sprites'

const { left, top, width, height } = HARBOUR_PICTURE

const outside: Place = {
  paint: paintHarbour,
  paintLit: paintHarbourLit,
  picture: { x: -left, y: -top, width, height },
  // Up far enough to see the top of the lighthouse from the end of the wall, and right far enough for all of the wheel.
  bounds: { x: -32, y: -56, width: 832, height: 560 },
  sprites: harbourSprites,
  glows: harbourGlows,
}

export const harbour = { harbour: outside, chandlery } satisfies Partial<Record<RoomId, Place>>
