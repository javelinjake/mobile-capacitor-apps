import type { LayoutId, TrackDimensions } from '@ld/skirting-board-gp-core'
import type * as THREE from 'three'
import type { LayoutParts } from './layouts'
import type { RoomDrawing } from './rooms'
import { roomOf } from '@ld/skirting-board-gp-core'
import { buildLayout } from './layouts'
import { drawRoom } from './rooms'
import { disposeTree } from './sketch'

/** A circuit in a house: which one, and the ink the house is drawn in. */
export interface Spot {
  layout: LayoutId
  ink: number
}

export function sameSpot(a: Spot, b: Spot): boolean {
  return a.layout === b.layout && a.ink === b.ink
}

/** A room is drawn again for each house it is in; the circuits in it look the same everywhere. */
const roomKey = ({ layout, ink }: Spot) => `${roomOf(layout)}/${ink}`

/**
 * The rooms and circuits built so far. Each is built once, hidden, and shown when it is wanted. There are eighteen rooms
 * and a phone needs two of them at most, the one in view and the one coming next, so the rest are thrown away.
 */
export class Scenery {
  private readonly rooms = new Map<string, RoomDrawing>()
  private readonly layouts = new Map<LayoutId, LayoutParts>()

  constructor(private readonly scene: THREE.Scene, private readonly track: TrackDimensions) {}

  has(spot: Spot): boolean {
    return this.layouts.has(spot.layout) && this.rooms.has(roomKey(spot))
  }

  layout(spot: Spot): LayoutParts {
    const { layout, ink } = spot
    let parts = this.layouts.get(layout)
    if (!parts) {
      parts = buildLayout(layout, this.track)
      this.scene.add(parts.mesh, parts.trace)
      this.layouts.set(layout, parts)
    }
    if (!this.rooms.has(roomKey(spot))) {
      const drawing = drawRoom(roomOf(layout), ink)
      drawing.group.visible = false
      this.scene.add(drawing.group)
      this.rooms.set(roomKey(spot), drawing)
    }
    return parts
  }

  /** Shows one room and hides the others. */
  showRoom(spot: Spot) {
    for (const [key, drawing] of this.rooms) {
      drawing.group.visible = key === roomKey(spot)
      drawing.openHallway(spot.layout === 'hallway')
    }
  }

  /** Shows a room and its circuit without hiding anything, so their shaders can be compiled. Returns a way back. */
  reveal(spot: Spot): () => void {
    const parts = this.layout(spot)
    const drawing = this.rooms.get(roomKey(spot))!
    const before = { mesh: parts.mesh.visible, room: drawing.group.visible }
    parts.mesh.visible = true
    drawing.group.visible = true
    return () => {
      parts.mesh.visible = before.mesh
      drawing.group.visible = before.room
    }
  }

  /** Throws away every room and circuit but those named. */
  keep(spots: readonly Spot[]) {
    const kept = new Set(spots.map(spot => roomOf(spot.layout)))
    const keys = new Set(spots.map(roomKey))
    for (const [id, parts] of this.layouts) {
      if (kept.has(roomOf(id)))
        continue
      this.scene.remove(parts.mesh, parts.trace)
      disposeTree(parts.mesh)
      disposeTree(parts.trace)
      this.layouts.delete(id)
    }
    for (const [key, drawing] of this.rooms) {
      if (keys.has(key))
        continue
      this.scene.remove(drawing.group)
      disposeTree(drawing.group)
      this.rooms.delete(key)
    }
  }
}
