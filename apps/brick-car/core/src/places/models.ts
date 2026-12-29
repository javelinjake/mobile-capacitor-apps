import type { LooseThing, Prop, StaticBox } from '../environment'
import type { Vec3 } from '../units'
import { turnAboutY } from '../environment'

/** How many times life size the toy's world is: a real 8 mm stud is 0.1 here. */
export const TOY_SCALE = 12.5

/** The real sizes of the models, in metres: across, up, deep. */
export const MODEL_SIZES = {
  chair: [0.639, 1.264, 0.662],
  stool: [0.425, 0.437, 0.442],
  apple: [0.098, 0.085, 0.096],
  lemon: [0.069, 0.095, 0.068],
  food_box: [0.524, 0.238, 0.114],
  wet_sign: [0.3, 0.6, 0.3],
  plant: [0.17, 0.268, 0.186],
  flower_pot: [0.266, 0.222, 0.263],
  watering_can: [0.191, 0.197, 0.452],
  football: [0.221, 0.22, 0.22],
  rock: [0.169, 0.144, 0.321],
  boots: [0.891, 0.373, 0.269],
  books: [0.551, 0.237, 0.163],
  armchair: [0.82, 1.023, 0.987],
  coffee_table: [1.202, 0.39, 0.6],
  duck: [0.214, 0.286, 0.3],
  baseball: [0.074, 0.076, 0.075],
  tyre: [0.6, 0.6, 0.165],
  toolbox: [0.4, 0.347, 0.292],
  drill: [0.183, 0.185, 0.052],
  crate: [0.506, 0.254, 0.406],
  cardboard: [0.387, 0.342, 0.516],
  tin: [0.1, 0.15, 0.1],
  barrier: [1.567, 1.112, 0.442],
  barrel: [0.563, 0.88, 0.563],
  wood_crate: [0.825, 0.35, 0.409],
  hydrant: [0.875, 0.799, 0.318],
} as const satisfies Record<string, Vec3>

export type ModelId = keyof typeof MODEL_SIZES

export interface PlacedProp {
  prop: Prop
  boxes: StaticBox[]
}

export interface PropOptions {
  yaw?: number
  /** Times real size: 1 is a real chair seen by a toy. */
  size?: number
  y?: number
  lying?: boolean
  /** `legs` leaves the middle open, so a car can drive under it. */
  solid?: 'box' | 'legs' | 'none'
}

/** A real object put down on the floor, with something solid where it stands. */
export function place(id: string, model: ModelId, x: number, z: number, options: PropOptions = {}): PlacedProp {
  const { yaw = 0, size = 1, y = 0, lying = false, solid = 'box' } = options
  const scale = TOY_SCALE * size
  const [across, up, deep] = MODEL_SIZES[model]
  // Laid on its side, up and deep change places.
  const half: Vec3 = [across * scale / 2, (lying ? deep : up) * scale / 2, (lying ? up : deep) * scale / 2]
  const prop: Prop = { id, model, at: [x, y, z], yaw, scale, ...(lying ? { lying } : {}) }
  const turned = (dx: number, dz: number) => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)] as const
  const box = (name: string, dx: number, dz: number, size3: Vec3): StaticBox => {
    const [px, pz] = turned(dx, dz)
    return { id: name, centre: [px, y + size3[1], pz], half: size3, rotation: turnAboutY(yaw), surface: 'plank', solid: 'prop', skin: 'none' }
  }
  if (solid === 'none')
    return { prop, boxes: [] }
  if (solid === 'box')
    return { prop, boxes: [box(`${id}-solid`, 0, 0, half)] }
  const leg = 0.35
  const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const
  return { prop, boxes: corners.map(([sx, sz], index) => box(`${id}-leg-${index}`, sx * (half[0] - leg * 1.6), sz * (half[2] - leg * 1.6), [leg, half[1], leg])) }
}

const BRICK_COLOURS = ['red', 'yellow', 'blue', 'green', 'orange', 'white'] as const

/** One big toy brick, two studs by four, twice the size of the ones the cars are made of. */
export const LOOSE_BRICK: { half: Vec3, mass: number } = { half: [0.4, 0.12, 0.2], mass: 0.04 }

/** Towers of big toy bricks set out like bowling pins, the point of the triangle towards -z. */
export function brickPins(id: string, x: number, z: number, rows: number, apart: number, high: number): LooseThing[] {
  const [, hy] = LOOSE_BRICK.half
  const towers = Array.from({ length: rows }, (_, row) => Array.from({ length: row + 1 }, (_, index) => [x + (index - row / 2) * apart, z + row * apart] as const)).flat()
  return towers.flatMap(([tx, tz], tower) => Array.from({ length: high }, (_, level) => ({
    id: `${id}-${tower}-${level}`,
    kind: 'brick' as const,
    at: [tx, hy + level * hy * 2.002, tz] as const,
    half: LOOSE_BRICK.half,
    mass: LOOSE_BRICK.mass,
    // Every other brick is laid across the one below.
    yaw: (level % 2) * Math.PI / 2,
    colour: BRICK_COLOURS[(tower + level) % BRICK_COLOURS.length]!,
  })))
}

/** A pyramid of big toy bricks to drive through. */
export function brickStack(id: string, x: number, z: number, base: number): LooseThing[] {
  const [hx, hy] = LOOSE_BRICK.half
  const stack: LooseThing[] = []
  for (let row = 0; row < base; row++) {
    for (let index = 0; index < base - row; index++) {
      stack.push({
        id: `${id}-${row}-${index}`,
        kind: 'brick',
        at: [x + (index - (base - row - 1) / 2) * hx * 2.1, hy + row * hy * 2.002, z],
        half: LOOSE_BRICK.half,
        mass: LOOSE_BRICK.mass,
        colour: BRICK_COLOURS[(row + index) % BRICK_COLOURS.length]!,
      })
    }
  }
  return stack
}
