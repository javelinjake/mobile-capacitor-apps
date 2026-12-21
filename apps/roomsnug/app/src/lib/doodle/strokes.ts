import type { DrawnStroke } from '@ld/game'
import type { ChainView, Point, RoomView, Stroke } from '@ld/roomsnug-core'
import { pens, penWidths } from '@ld/roomsnug-content/themes'
import { decodePoints, DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { listNames, nameOf } from '@/hooks/use-room'

export const GRID = DEFAULT_CONFIG.doodle.grid

/** A stroke being drawn on this phone, before it is packed to send. */
export interface OwnStroke {
  points: Point[]
  pen: number
  width: number
}

export function penStroke(stroke: OwnStroke): DrawnStroke {
  return { points: stroke.points, color: pens[stroke.pen]?.color ?? pens[0].color, width: penWidths[stroke.width]?.size ?? penWidths[0].size }
}

/** A stroke as the server sends it, ready to draw. */
export function sentStroke(stroke: Stroke): DrawnStroke {
  return penStroke({ points: decodePoints(stroke.points), pen: stroke.color, width: stroke.width })
}

export function chainStrokes(chain: ChainView): DrawnStroke[] {
  return chain.layers.flatMap(layer => layer.strokes.map(sentStroke))
}

/** Who drew on a chain, in order, each once: "Sam, Priya and you". */
export function chainArtists(room: RoomView, chain: ChainView): string {
  return listNames([...new Set(chain.layers.map(layer => layer.playerId))].map(id => nameOf(room, id)))
}
