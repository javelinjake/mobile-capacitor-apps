import type { LayoutId, RoomId, TrackDimensions } from '@ld/skirting-board-gp-core'
import type * as THREE from 'three'
import type { LayoutParts } from './layouts'
import type { RoomDrawing } from './rooms'
import { roomOf } from '@ld/skirting-board-gp-core'
import { buildLayout } from './layouts'
import { drawRoom } from './rooms'
import { disposeTree } from './sketch'

/**
 * The rooms and circuits built so far. Each is built once, hidden, and shown when it is wanted. There are twelve rooms
 * and a phone needs two of them at most, the one in view and the one coming next, so the rest are thrown away.
 */
export class Scenery {
  private readonly rooms = new Map<RoomId, RoomDrawing>()
  private readonly layouts = new Map<LayoutId, LayoutParts>()

  constructor(private readonly scene: THREE.Scene, private readonly track: TrackDimensions) {}

  has(id: LayoutId): boolean {
    return this.layouts.has(id)
  }

  layout(id: LayoutId): LayoutParts {
    let parts = this.layouts.get(id)
    if (!parts) {
      parts = buildLayout(id, this.track)
      this.scene.add(parts.mesh, parts.trace)
      this.layouts.set(id, parts)
    }
    const room = roomOf(id)
    if (!this.rooms.has(room)) {
      const drawing = drawRoom(room)
      drawing.group.visible = false
      this.scene.add(drawing.group)
      this.rooms.set(room, drawing)
    }
    return parts
  }

  /** Shows one room and hides the others. */
  showRoom(id: LayoutId) {
    for (const [room, drawing] of this.rooms) {
      drawing.group.visible = room === roomOf(id)
      if (room === 'bedroom')
        drawing.openHallway(id === 'hallway')
    }
  }

  /** Shows a room and its circuit without hiding anything, so their shaders can be compiled. Returns a way back. */
  reveal(id: LayoutId): () => void {
    const parts = this.layout(id)
    const drawing = this.rooms.get(roomOf(id))!
    const before = { mesh: parts.mesh.visible, room: drawing.group.visible }
    parts.mesh.visible = true
    drawing.group.visible = true
    return () => {
      parts.mesh.visible = before.mesh
      drawing.group.visible = before.room
    }
  }

  /** Throws away every room and circuit but those named. */
  keep(ids: readonly LayoutId[]) {
    const rooms = new Set(ids.map(roomOf))
    for (const [id, parts] of this.layouts) {
      if (rooms.has(roomOf(id)))
        continue
      this.scene.remove(parts.mesh, parts.trace)
      disposeTree(parts.mesh)
      disposeTree(parts.trace)
      this.layouts.delete(id)
    }
    for (const [room, drawing] of this.rooms) {
      if (rooms.has(room))
        continue
      this.scene.remove(drawing.group)
      disposeTree(drawing.group)
      this.rooms.delete(room)
    }
  }
}
