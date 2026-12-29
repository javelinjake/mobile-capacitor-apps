import type { EnvironmentDefinition, StaticBox } from '../environment'
import type { RoomPhoto } from '../room'
import { rampBox } from '../environment'
import { roomFloor, roomWalls } from '../room'
import { brickStack, place } from './models'

const room: RoomPhoto = {
  photo: 'garden',
  at: [0, 0],
  height: 20,
  facing: 230,
  outline: [
    [0, 12.3],
    [10, 12],
    [13, 9],
    [22, 4.4],
    [40, 4.8],
    [60, 5],
    [66, 6],
    [74, 7.8],
    [82, 7.8],
    [88, 7],
    [92, 7],
    [100, 9.4],
    [110, 11.4],
    [120, 13.4],
    [130, 14.6],
    [140, 15.4],
    [147, 15.4],
    [160, 14.3],
    [170, 13.8],
    [180, 12.7],
    [186, 15],
    [190, 18.2],
    [196, 19.8],
    [205, 20.2],
    [212, 19.4],
    [220, 17.2],
    [222.5, 13.3],
    [230, 14.2],
    [240, 15.3],
    [250, 14.8],
    [253, 12.8],
    [262, 12.4],
    [272, 11.6],
    [282, 10.4],
    [292, 8.8],
    [300, 7.6],
    [307, 7],
    [318, 7.6],
    [329, 7.8],
    [333, 12.8],
    [336, 14],
    [346, 13.4],
  ],
  ceiling: 320,
  tint: [1, 1, 1],
  sun: { across: 216, up: 64, colour: '#fff3dc', strength: 3.6 },
}

const props = [
  place('pot-1', 'flower_pot', 15, 14, { yaw: 0.4 }),
  place('pot-2', 'flower_pot', 18.5, 16, { yaw: 2 }),
  place('can', 'watering_can', -16, -2, { yaw: 0.8 }),
  place('boots', 'boots', 17, -6, { yaw: -0.5, solid: 'box' }),
  place('rock-1', 'rock', -15, 12, { yaw: 0.5 }),
  place('rock-2', 'rock', -14, 17, { yaw: 2.2, size: 0.7 }),
  place('rock-3', 'rock', 4.5, 6, { yaw: 1.2, size: 0.5 }),
]

const bank = (id: string, x: number): StaticBox => rampBox(id, -4, 6, 0, 1.8, x, [0.06, 0.1], 'plank', 0.12, 'wall', 'planks')

const boxes: StaticBox[] = [
  roomFloor(room, 'grass'),
  ...roomWalls(room),
  // Mud run: a long muddy strip across the lane
  { id: 'mud', centre: [-9, -0.49, 4], half: [2.4, 0.5, 6.2], surface: 'mud', skin: 'mud' },
  // Hill climb: a soil bank up to a flat top, with low rails
  rampBox('bank', -4, 6, 0, 1.8, 9, [1.6, 0.1], 'grass', 0, undefined, 'grass'),
  { id: 'bank-top', centre: [9, 1.7, 9.2], half: [1.6, 0.1, 3.2], surface: 'grass', skin: 'grass' },
  { id: 'bank-core', centre: [9, 0.8, 9.2], half: [1.55, 0.8, 3.15], surface: 'grass', solid: 'prop', skin: 'planks' },
  { id: 'bank-core-low', centre: [9, 0.4, 4], half: [1.55, 0.4, 1.9], surface: 'grass', solid: 'prop', skin: 'planks' },
  bank('bank-rail-l', 10.7),
  bank('bank-rail-r', 7.3),
  { id: 'top-rail-l', centre: [10.7, 1.9, 9.2], half: [0.06, 0.12, 3.2], surface: 'plank', solid: 'wall', skin: 'planks' },
  { id: 'top-rail-r', centre: [7.3, 1.9, 9.2], half: [0.06, 0.12, 3.2], surface: 'plank', solid: 'wall', skin: 'planks' },
  { id: 'top-end', centre: [9, 1.9, 12.5], half: [1.7, 0.12, 0.06], surface: 'plank', solid: 'wall', skin: 'planks' },
  // Plank jump: a wooden plank on a stack of blocks
  rampBox('plank', -4.5, -1, 0, 0.3, 0, [1.2, 0.05], 'plank', 0, undefined, 'plywood'),
  ...props.flatMap(item => item.boxes),
]

/**
 * The garden: grass, a muddy strip, a bank to climb and a plank ramp to jump from. Each has its own lane, side by
 * side, so the same place serves the mud run, the hill climb, the plank jump and free driving.
 */
export const GARDEN: EnvironmentDefinition = {
  id: 'garden',
  name: 'Garden',
  version: 2,
  look: { sky: '#9ed8ff', ground: '#5b8a3a' },
  ground: { skin: 'grass', repeat: 5, strength: 0.9 },
  room,
  boxes,
  props: props.map(item => item.prop),
  loose: [
    { id: 'football', kind: 'ball', at: [5, 1.375, 20], half: [1.375, 1.375, 1.375], mass: 0.35, colour: 'white' },
    ...brickStack('stack', -4, 24, 4),
  ],
  lines: [
    { id: 'land-line', points: [[1.2, 0], [-1.2, 0]], width: 0.1, colour: '#ffffff' },
    { id: 'mud-in', points: [[-6.6, -2.4], [-11.4, -2.4]], width: 0.1, colour: '#ffffff' },
    { id: 'mud-out', points: [[-6.6, 10.4], [-11.4, 10.4]], width: 0.1, colour: '#ffffff' },
    { id: 'mud-finish', points: [[-6.6, 20], [-11.4, 20]], width: 0.5, colour: '#ffffff', chequered: true },
  ],
  decor: [
    { id: 'plank-stack-1', centre: [0, 0.03, -3.3], half: [1.1, 0.03, 0.3], colour: '#ffd21f' },
    { id: 'plank-stack-2', centre: [0, 0.08, -2.0], half: [1.1, 0.08, 0.3], colour: '#19b3a6' },
  ],
}
