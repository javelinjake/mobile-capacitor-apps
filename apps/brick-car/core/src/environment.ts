import type { SurfaceId } from './physics-config'
import type { RoomPhoto } from './room'
import type { Vec3 } from './units'

export type PlaceId = 'kitchen' | 'garden' | 'lounge' | 'garage' | 'street'

export type Turn = readonly [number, number, number, number]

/** What a box is made of to look at. `none` is there but not drawn: the room's photo or a model shows it. */
export type SkinId = 'none' | 'plywood' | 'planks' | 'concrete' | 'mud' | 'grass' | 'toy'

/** One solid block of ground or scenery: a box, possibly tilted, made of one surface. */
export interface StaticBox {
  id: string
  /** Centre of the box in the world, in metres. */
  centre: Vec3
  half: Vec3
  /** Tilt as a quaternion [x, y, z, w]. Defaults to none. */
  rotation?: Turn
  surface: SurfaceId
  /** Walls and props: touching one is a collision. Ground and ramps are not. */
  solid?: 'wall' | 'prop'
  /** Looks only. Without one it is drawn as its surface. */
  skin?: SkinId
  colour?: string
}

/** A marking: drawn, never collided with. */
export interface DecorBox {
  id: string
  centre: Vec3
  half: Vec3
  colour: string
  rotation?: Turn
}

/** A strip of tape or paint on the ground, through points [x, z]. */
export interface Line {
  id: string
  points: ReadonlyArray<readonly [number, number]>
  width: number
  colour: string
  closed?: boolean
  chequered?: boolean
}

/** A real object standing in the place. The solid part of it is in `boxes`; this is only how it is drawn. */
export interface Prop {
  id: string
  model: string
  at: Vec3
  yaw: number
  /** Times its real size in the toy's world. */
  scale: number
  /** Laid over on to its side: a quarter turn about x. */
  lying?: boolean
}

/** Something a car can knock about: a toy brick, or a ball. */
export interface LooseThing {
  id: string
  kind: 'brick' | 'ball'
  at: Vec3
  /** Half its size; a ball's radius is the first number. */
  half: Vec3
  mass: number
  yaw?: number
  colour: string
}

export interface EnvironmentDefinition {
  id: string
  name: string
  version: number
  boxes: StaticBox[]
  decor: DecorBox[]
  lines: Line[]
  props: Prop[]
  loose: LooseThing[]
  /** The real place around the track. Without one it is a plain floor under a plain sky. */
  room?: RoomPhoto
  /** What the ground is made of, close up. */
  ground: { skin: SkinId, /** Metres one copy of the picture covers. */ repeat: number, /** 0 to 1. */ strength: number }
  look: { sky: string, ground: string }
}

/** A quaternion for a rotation about the lateral (x) axis, positive tipping the +z end down. */
export const tiltAboutX = (angle: number): Turn => [Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)]

/** A quaternion for a rotation about the up axis. */
export const turnAboutY = (angle: number): Turn => [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)]

/** The flat test surface used for headless simulation: a big floor and one gentle ramp. */
export const TEST_TRACK: EnvironmentDefinition = {
  id: 'test-track',
  name: 'Test track',
  version: 1,
  look: { sky: '#bfe3ff', ground: '#8aa39b' },
  ground: { skin: 'concrete', repeat: 4, strength: 1 },
  decor: [],
  lines: [],
  props: [],
  loose: [],
  boxes: [
    { id: 'floor', centre: [0, -0.5, 0], half: [60, 0.5, 60], surface: 'plastic' },
    { id: 'ramp', centre: [0, 0.18, 6], half: [0.9, 0.05, 1.5], rotation: tiltAboutX(-0.2), surface: 'plank' },
  ],
}

/** A flat board from one height to another along z. Its top face is the line between them, lifted by `lift`. */
export function rampBox(id: string, z0: number, z1: number, y0: number, y1: number, x: number, half: readonly [number, number], surface: StaticBox['surface'], lift = 0, solid?: StaticBox['solid'], skin?: SkinId): StaticBox {
  const angle = Math.atan2(y0 - y1, z1 - z0)
  const length = Math.hypot(z1 - z0, y0 - y1)
  const normal = [Math.cos(angle), Math.sin(angle)] as const
  const mid = [(y0 + y1) / 2, (z0 + z1) / 2] as const
  const thickness = half[1]
  return {
    id,
    centre: [x, mid[0] + normal[0] * (lift - thickness), mid[1] + normal[1] * (lift - thickness)],
    half: [half[0], thickness, length / 2],
    rotation: tiltAboutX(angle),
    surface,
    ...(solid ? { solid } : {}),
    ...(skin ? { skin } : {}),
  }
}
