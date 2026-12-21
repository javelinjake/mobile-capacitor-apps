import type { SurfaceId } from './physics-config'
import type { Vec3 } from './units'

/** One solid block of ground or scenery: a box, possibly tilted, made of one surface. */
export interface StaticBox {
  id: string
  /** Centre of the box in the world, in metres. */
  centre: Vec3
  half: Vec3
  /** Tilt as a quaternion [x, y, z, w]. Defaults to none. */
  rotation?: readonly [number, number, number, number]
  surface: SurfaceId
  /** Walls and props: touching one is a collision. Ground and ramps are not. */
  solid?: 'wall' | 'prop'
}

/** A painted marking or prop: drawn, never collided with. */
export interface DecorBox {
  id: string
  centre: Vec3
  half: Vec3
  colour: string
  rotation?: readonly [number, number, number, number]
}

export interface EnvironmentDefinition {
  id: string
  version: number
  boxes: StaticBox[]
  decor: DecorBox[]
  /** Where the sky and light come from, for the renderer. */
  look: { sky: string, ground: string }
}

/** A quaternion for a rotation about the lateral (x) axis, positive tipping the +z end down. */
export const tiltAboutX = (angle: number) => [Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)] as const

/** The flat test surface used while building and for headless simulation: a big floor and one gentle ramp. */
export const TEST_TRACK: EnvironmentDefinition = {
  id: 'test-track',
  version: 1,
  look: { sky: '#bfe3ff', ground: '#8aa39b' },
  decor: [],
  boxes: [
    { id: 'floor', centre: [0, -0.5, 0], half: [60, 0.5, 60], surface: 'plastic' },
    { id: 'ramp', centre: [0, 0.18, 6], half: [0.9, 0.05, 1.5], rotation: tiltAboutX(-0.2), surface: 'plank' },
  ],
}

/** Slope of the kitchen ramp: 2 metres of drop over ten metres of run. */
export const KITCHEN_RAMP = { drop: 2, run: 10, angle: Math.atan2(2, 10) }

export function rampBox(id: string, z0: number, z1: number, y0: number, y1: number, x: number, half: readonly [number, number], surface: StaticBox['surface'], lift = 0, solid?: StaticBox['solid']): StaticBox {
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
    solid,
  }
}

/**
 * The kitchen: a table top, a broad toy-track ramp down to the tiled floor, then a long straight and open floor for the
 * stopping box, the slide corner and the coast test. Low rails keep a car on the ramp. Metres; the car faces +z.
 */
export const KITCHEN: EnvironmentDefinition = {
  id: 'kitchen',
  version: 1,
  look: { sky: '#f6e7c8', ground: '#cdb48a' },
  boxes: [
    { id: 'floor', centre: [0, -0.5, 24], half: [16, 0.5, 40], surface: 'tile' },
    { id: 'tabletop', centre: [0, KITCHEN_RAMP.drop - 0.05, -2], half: [1.4, 0.05, 2.2], surface: 'plank' },
    rampBox('ramp', 0, 10, KITCHEN_RAMP.drop, 0, 0, [1.1, 0.05], 'plastic'),
    rampBox('rail-l', 0, 10, KITCHEN_RAMP.drop, 0, 1.2, [0.06, 0.08], 'plank', 0.1, 'wall'),
    rampBox('rail-r', 0, 10, KITCHEN_RAMP.drop, 0, -1.2, [0.06, 0.08], 'plank', 0.1, 'wall'),
    { id: 'table-rail-l', centre: [1.35, KITCHEN_RAMP.drop + 0.1, -2], half: [0.05, 0.1, 2.2], surface: 'plank', solid: 'wall' },
    { id: 'table-rail-r', centre: [-1.35, KITCHEN_RAMP.drop + 0.1, -2], half: [0.05, 0.1, 2.2], surface: 'plank', solid: 'wall' },
    { id: 'table-back', centre: [0, KITCHEN_RAMP.drop + 0.1, -4.25], half: [1.4, 0.1, 0.05], surface: 'plank', solid: 'wall' },
    { id: 'wall-far', centre: [0, 0.5, 63.5], half: [16, 0.5, 0.5], surface: 'tile', solid: 'wall' },
    { id: 'wall-left', centre: [16.5, 0.5, 24], half: [0.5, 0.5, 40], surface: 'tile', solid: 'wall' },
    { id: 'wall-right', centre: [-16.5, 0.5, 24], half: [0.5, 0.5, 40], surface: 'tile', solid: 'wall' },
    { id: 'wall-near', centre: [0, 0.5, -15.5], half: [16, 0.5, 0.5], surface: 'tile', solid: 'wall' },
  ],
  decor: [
    // Quick Start lane
    { id: 'qs-l', centre: [-6.7, 0.002, 4], half: [0.03, 0.002, 14], colour: '#ff7a1a' },
    { id: 'qs-r', centre: [-5.3, 0.002, 4], half: [0.03, 0.002, 14], colour: '#ff7a1a' },
    // Stop Box: the lane, the test line, the end line
    { id: 'sb-l', centre: [5.3, 0.002, 5], half: [0.03, 0.002, 12], colour: '#ff7a1a' },
    { id: 'sb-r', centre: [6.7, 0.002, 5], half: [0.03, 0.002, 12], colour: '#ff7a1a' },
    { id: 'sb-start', centre: [6, 0.003, 4], half: [0.7, 0.002, 0.05], colour: '#ffffff' },
    { id: 'sb-end', centre: [6, 0.003, 16], half: [0.7, 0.002, 0.05], colour: '#ff5470' },
    // Slide corner: the approach and a ring of markers round the bend
    { id: 'sc-l', centre: [-8.2, 0.002, 1], half: [0.03, 0.002, 11], colour: '#19c6e6' },
    { id: 'sc-r', centre: [-11.8, 0.002, 1], half: [0.03, 0.002, 11], colour: '#19c6e6' },
    // Coast lane
    { id: 'co-l', centre: [11.3, 0.002, 0], half: [0.03, 0.002, 12], colour: '#ff7a1a' },
    { id: 'co-r', centre: [12.7, 0.002, 0], half: [0.03, 0.002, 12], colour: '#ff7a1a' },
    { id: 'co-cut', centre: [12, 0.003, -2], half: [0.7, 0.002, 0.05], colour: '#ffd21f' },
    { id: 'co-end', centre: [12, 0.003, 6], half: [0.7, 0.002, 0.05], colour: '#ffffff' },
  ],
}

const slideMarkers: DecorBox[] = Array.from({ length: 9 }, (_, index) => {
  const angle = (index / 8) * (Math.PI / 2)
  const [cx, cz, radius] = [-4, 12, 6]
  return { id: `sc-post-${index}`, centre: [cx - Math.cos(angle) * (radius + 2.2), 0.05, cz + Math.sin(angle) * (radius + 2.2)] as const, half: [0.05, 0.05, 0.05] as const, colour: '#ffd21f' }
})
KITCHEN.decor.push(...slideMarkers)

function wall(id: string, centre: readonly [number, number, number], half: readonly [number, number, number], surface: StaticBox['surface'] = 'grass'): StaticBox {
  return { id, centre, half, surface, solid: 'wall' }
}

/**
 * The garden: grass, a muddy strip, a soil bank to climb and a plank ramp to jump from. Each has its own lane, side
 * by side, so the same place serves the mud run, the hill climb, the plank jump and free driving.
 */
export const GARDEN: EnvironmentDefinition = {
  id: 'garden',
  version: 1,
  look: { sky: '#9ed8ff', ground: '#5b8a3a' },
  boxes: [
    { id: 'lawn', centre: [0, -0.5, 20], half: [32, 0.5, 52], surface: 'grass' },
    // Mud run: a long muddy strip across the lane
    { id: 'mud', centre: [-9, -0.49, 4], half: [2.4, 0.5, 6.2], surface: 'mud' },
    // Hill climb: a soil bank up to a flat top, with low rails
    rampBox('bank', -4, 6, 0, 1.8, 9, [1.6, 0.1], 'grass'),
    { id: 'bank-top', centre: [9, 1.7, 9.2], half: [1.6, 0.1, 3.2], surface: 'grass' },
    rampBox('bank-rail-l', -4, 6, 0, 1.8, 10.7, [0.06, 0.1], 'plank', 0.12, 'wall'),
    rampBox('bank-rail-r', -4, 6, 0, 1.8, 7.3, [0.06, 0.1], 'plank', 0.12, 'wall'),
    { id: 'top-rail-l', centre: [10.7, 1.9, 9.2], half: [0.06, 0.12, 3.2], surface: 'plank', solid: 'wall' },
    { id: 'top-rail-r', centre: [7.3, 1.9, 9.2], half: [0.06, 0.12, 3.2], surface: 'plank', solid: 'wall' },
    { id: 'top-end', centre: [9, 1.9, 12.5], half: [1.7, 0.12, 0.06], surface: 'plank', solid: 'wall' },
    // Plank jump: a wooden plank on a stack of blocks
    rampBox('plank', -4.5, -1, 0, 0.3, 0, [1.2, 0.05], 'plank'),
    wall('fence-far', [0, 1, 72.5], [32, 1, 0.5]),
    wall('fence-near', [0, 1, -32.5], [32, 1, 0.5]),
    wall('fence-left', [32.5, 1, 20], [0.5, 1, 52]),
    wall('fence-right', [-32.5, 1, 20], [0.5, 1, 52]),
  ],
  decor: [
    { id: 'mud-pool', centre: [-9, 0.012, 4], half: [0.9, 0.002, 1.2], colour: '#4aa3df' },
    { id: 'plank-stack-1', centre: [0, 0.07, -3.3], half: [1.1, 0.07, 0.3], colour: '#ffd21f' },
    { id: 'plank-stack-2', centre: [0, 0.12, -2.0], half: [1.1, 0.12, 0.3], colour: '#19b3a6' },
    { id: 'land-line', centre: [0, 0.003, 0], half: [1.2, 0.002, 0.05], colour: '#ffffff' },
    { id: 'mud-in', centre: [-9, 0.012, -2.1], half: [2.4, 0.002, 0.05], colour: '#ffffff' },
    { id: 'mud-out', centre: [-9, 0.012, 10.1], half: [2.4, 0.002, 0.05], colour: '#ffffff' },
    { id: 'mud-finish', centre: [-9, 0.003, 20], half: [2.4, 0.002, 0.08], colour: '#ff5470' },
  ],
}
