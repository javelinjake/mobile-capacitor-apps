import type { DecorBox, EnvironmentDefinition, StaticBox } from '../environment'
import type { RoomPhoto } from '../room'
import { rampBox } from '../environment'
import { roomFloor, roomWalls } from '../room'
import { brickStack, place } from './models'

/** Slope of the kitchen ramp: 2 metres of drop over ten metres of run. */
export const KITCHEN_RAMP = { drop: 2, run: 10, angle: Math.atan2(2, 10) }

const room: RoomPhoto = {
  photo: 'kitchen',
  at: [0, 2],
  height: 20,
  facing: 189,
  outline: [
    [0, 47],
    [15, 47],
    [15.4, 23],
    [28, 22.5],
    [40, 31],
    [51, 28],
    [62, 33],
    [75, 36],
    [86, 38.5],
    [95, 39.6],
    [104, 39.8],
    [120, 37],
    [130, 34.5],
    [140, 30.8],
    [150, 26.5],
    [157, 24],
    [170, 26],
    [180.5, 27.5],
    [192, 34.5],
    [192.4, 28],
    [200, 27.4],
    [210, 26],
    [221, 24.4],
    [235, 30],
    [245, 34.5],
    [260, 38.8],
    [275, 40],
    [290, 39.7],
    [300, 37.5],
    [315, 34.5],
    [319, 34],
    [337, 35],
    [337.4, 43.5],
    [350, 46],
  ],
  ceiling: 33,
  tint: [1.02, 1.03, 1.3],
  sun: { across: 189, up: 32, colour: '#ffe9c4', strength: 2.2 },
}

const props = [
  place('chair-1', 'chair', 17, 13, { yaw: -1.9, solid: 'legs' }),
  place('chair-2', 'chair', -18, 25, { yaw: 0.7, solid: 'legs' }),
  place('stool', 'stool', 9, 29, { yaw: 0.3, solid: 'legs' }),
  place('food', 'food_box', -3.5, 29, { yaw: 0.35 }),
  place('apple', 'apple', 2.2, 25.5, { yaw: 1 }),
  place('lemon', 'lemon', 4.4, 26.6, { yaw: 2.1, lying: true }),
  place('sign', 'wet_sign', -11, 27, { yaw: 0.2 }),
  // The start of the ramp stands on a wooden crate.
  place('ramp-crate', 'wood_crate', 0, -2, { yaw: Math.PI / 2, size: 0.445, solid: 'none' }),
]

const boxes: StaticBox[] = [
  roomFloor(room, 'tile'),
  ...roomWalls(room),
  { id: 'tabletop', centre: [0, KITCHEN_RAMP.drop - 0.05, -2], half: [1.4, 0.05, 2.2], surface: 'plank', skin: 'plywood' },
  rampBox('ramp', 0, 10, KITCHEN_RAMP.drop, 0, 0, [1.1, 0.05], 'plastic', 0, undefined, 'plywood'),
  rampBox('rail-l', 0, 10, KITCHEN_RAMP.drop, 0, 1.2, [0.06, 0.08], 'plank', 0.1, 'wall', 'toy'),
  rampBox('rail-r', 0, 10, KITCHEN_RAMP.drop, 0, -1.2, [0.06, 0.08], 'plank', 0.1, 'wall', 'toy'),
  { id: 'table-rail-l', centre: [1.35, KITCHEN_RAMP.drop + 0.1, -2], half: [0.05, 0.1, 2.2], surface: 'plank', solid: 'wall', skin: 'toy' },
  { id: 'table-rail-r', centre: [-1.35, KITCHEN_RAMP.drop + 0.1, -2], half: [0.05, 0.1, 2.2], surface: 'plank', solid: 'wall', skin: 'toy' },
  { id: 'table-back', centre: [0, KITCHEN_RAMP.drop + 0.1, -4.25], half: [1.4, 0.1, 0.05], surface: 'plank', solid: 'wall', skin: 'toy' },
  // A wooden block holds the middle of the ramp up.
  { id: 'ramp-leg', centre: [0, 0.42, 5], half: [0.9, 0.42, 0.25], surface: 'plank', solid: 'prop', skin: 'planks' },
  ...props.flatMap(item => item.boxes),
]

const slideMarkers: DecorBox[] = Array.from({ length: 9 }, (_, index) => {
  const angle = (index / 8) * (Math.PI / 2)
  const [cx, cz, radius] = [-4, 12, 6]
  return { id: `sc-post-${index}`, centre: [cx - Math.cos(angle) * (radius + 2.2), 0.05, cz + Math.sin(angle) * (radius + 2.2)] as const, half: [0.05, 0.05, 0.05] as const, colour: '#ffd21f' }
})

const strip = (id: string, x: number, z0: number, z1: number, colour: string) => ({ id, points: [[x, z0], [x, z1]] as const, width: 0.08, colour })
const across = (id: string, x: number, z: number, colour: string, half = 0.7, width = 0.14) => ({ id, points: [[x + half, z], [x - half, z]] as const, width, colour })

/**
 * The kitchen: a plywood ramp off a wooden crate down to the tiled floor, then room on the floor for the quick start,
 * the stopping box, the slide corner and the coast test, each in its own taped lane. Metres; the car faces +z.
 */
export const KITCHEN: EnvironmentDefinition = {
  id: 'kitchen',
  name: 'Kitchen',
  version: 2,
  look: { sky: '#f6e7c8', ground: '#cdb48a' },
  ground: { skin: 'concrete', repeat: 3, strength: 0.35 },
  room,
  boxes,
  props: props.map(item => item.prop),
  loose: brickStack('stack', 0, 21, 4),
  lines: [
    strip('qs-l', -6.7, -10, 18, '#ff7a1a'),
    strip('qs-r', -5.3, -10, 18, '#ff7a1a'),
    strip('sb-l', 5.3, -7, 17, '#ff7a1a'),
    strip('sb-r', 6.7, -7, 17, '#ff7a1a'),
    across('sb-start', 6, 4, '#ffffff'),
    across('sb-end', 6, 16, '#ff3355'),
    strip('sc-l', -8.2, -10, 12, '#19c6e6'),
    strip('sc-r', -11.8, -10, 12, '#19c6e6'),
    strip('co-l', 11.3, -12, 12, '#ff7a1a'),
    strip('co-r', 12.7, -12, 12, '#ff7a1a'),
    across('co-cut', 12, -2, '#ffd21f'),
    across('co-end', 12, 6, '#ffffff'),
    { ...across('finish', 0, 13.4, '#ffffff', 2.2, 0.5), chequered: true },
  ],
  decor: slideMarkers,
}
