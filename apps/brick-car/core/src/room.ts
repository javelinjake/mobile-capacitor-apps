import type { StaticBox } from './environment'
import type { Vec3 } from './units'

/**
 * A real room or garden, made from one all-round photo. The photo was taken from a point above the ground; following
 * its foot-of-the-wall line down to the floor says how far away every wall is, so the photo can be laid on to walls
 * and a floor of the right shape. The same outline makes the solid walls, so what looks like a wall is one.
 */
export interface RoomPhoto {
  /** Which photo: the renderer's file name. */
  photo: string
  /** The point on the ground it was taken above, [x, z]. */
  at: readonly [number, number]
  /** How high above the ground it was taken, in world metres (a toy's world, so many times life size). */
  height: number
  /** Which part of the photo faces along +z: degrees across from its left edge. */
  facing: number
  /** The foot of the walls, going round: degrees across the photo, and degrees below the horizon. */
  outline: ReadonlyArray<readonly [number, number]>
  /** World metres. Outdoors it is only somewhere to paint the sky. */
  ceiling: number
  /** What the photo's colours are multiplied by, [red, green, blue]: takes out the yellow of a bulb or the blue of dusk. */
  tint: readonly [number, number, number]
  /** The sun, or the brightest window: degrees across the photo and above the horizon. */
  sun: { across: number, up: number, colour: string, strength: number }
}

const RAD = Math.PI / 180

/** Which way a point of the photo lies, as a unit vector. */
export function photoDirection(room: Pick<RoomPhoto, 'facing'>, across: number, up: number): Vec3 {
  const turn = (across - room.facing) * RAD
  const level = Math.cos(up * RAD)
  // Further across the photo is further to the right, and the car's right is -x.
  return [-Math.sin(turn) * level, Math.sin(up * RAD), Math.cos(turn) * level]
}

/** The corners of the room on the ground, [x, z], in the order of the outline. */
export function roomCorners(room: RoomPhoto): Array<readonly [number, number]> {
  return room.outline.map(([across, down]) => {
    const distance = room.height / Math.tan(down * RAD)
    const [x, , z] = photoDirection(room, across, 0)
    return [room.at[0] + x * distance, room.at[1] + z * distance] as const
  })
}

const WALL = { half: 0.5, height: 6 }

/** Solid walls just behind the outline. They are not drawn: the photo is what is seen there. */
export function roomWalls(room: RoomPhoto): StaticBox[] {
  const corners = roomCorners(room)
  return corners.map((from, index) => {
    const to = corners[(index + 1) % corners.length]!
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]]
    const length = Math.hypot(dx, dz)
    const angle = Math.atan2(-dz, dx)
    // The room is on the right going round clockwise from above, so outside is on the left.
    const outward = [dz / length * WALL.half, -dx / length * WALL.half] as const
    return {
      id: `room-${index}`,
      centre: [(from[0] + to[0]) / 2 + outward[0], WALL.height / 2, (from[1] + to[1]) / 2 + outward[1]],
      half: [length / 2 + WALL.half * 0.5, WALL.height / 2, WALL.half],
      rotation: [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)],
      surface: 'plastic',
      solid: 'wall',
      skin: 'none',
    }
  })
}

/** A flat floor that reaches past every wall. */
export function roomFloor(room: RoomPhoto, surface: StaticBox['surface']): StaticBox {
  const corners = roomCorners(room)
  const reach = (axis: 0 | 1) => Math.max(...corners.map(corner => Math.abs(corner[axis] - room.at[axis]))) + 4
  return { id: 'floor', centre: [room.at[0], -0.5, room.at[1]], half: [reach(0), 0.5, reach(1)], surface, skin: 'none' }
}

/** Is a point on the ground inside the room, and at least this far from its walls? */
export function insideRoom(room: RoomPhoto, x: number, z: number, margin = 0): boolean {
  const corners = roomCorners(room)
  let inside = false
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [ax, az] = corners[i]!
    const [bx, bz] = corners[j]!
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax)
      inside = !inside
    const along = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
    if (Math.hypot(x - ax - along * (bx - ax), z - az - along * (bz - az)) < margin)
      return false
  }
  return inside
}
