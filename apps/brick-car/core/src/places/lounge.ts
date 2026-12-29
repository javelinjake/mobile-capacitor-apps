import type { Course } from '../course'
import type { EnvironmentDefinition, StaticBox } from '../environment'
import type { RoomPhoto } from '../room'
import { courseLines } from '../course'
import { rampBox } from '../environment'
import { roomFloor, roomWalls } from '../room'
import { brickStack, place } from './models'

const room: RoomPhoto = {
  photo: 'lounge',
  at: [0, 0],
  height: 20,
  facing: 190,
  outline: [
    [0, 31],
    [5, 31],
    [8, 24.5],
    [22, 26.5],
    [34, 25.5],
    [39.5, 36.5],
    [54, 41],
    [62, 35],
    [68, 33.5],
    [77, 30.5],
    [82, 29.5],
    [84, 29.5],
    [100, 31],
    [105.5, 32.4],
    [112, 32.4],
    [117, 33],
    [131, 31.4],
    [137, 30],
    [142, 29.5],
    [150, 25.5],
    [157, 23.3],
    [163, 20.6],
    [180, 21],
    [204, 21.4],
    [205, 28.6],
    [214, 29],
    [230, 29.5],
    [234.5, 28.8],
    [236, 24.6],
    [237.5, 28.5],
    [245, 32.6],
    [251, 31],
    [258, 33],
    [264.5, 38],
    [275, 39.5],
    [281, 39],
    [290, 38.4],
    [291, 34.6],
    [294, 31],
    [305, 30],
    [314, 28.6],
    [318, 30.6],
    [328, 28.4],
    [333, 29],
    [341, 25.4],
    [347, 25],
    [352, 30.6],
  ],
  ceiling: 48,
  tint: [1.03, 1.02, 1.04],
  sun: { across: 262, up: 34, colour: '#fff1e0', strength: 2 },
}

/** The living room Grand Prix: under the coffee table, round the toys and back. */
export const LOUNGE_COURSE: Course = {
  points: [[13, -7], [13, 6], [12, 18], [5, 25], [-3, 21], [-4, 12], [-11, 7], [-14, -4], [-11, -15], [-2, -19.5], [7, -16]],
  width: 4,
}

/** How far you roll: a board leaning on a pile of books, 1.6 metres up. */
export const LOUNGE_RAMP = { top: -37, foot: -27, height: 1.6, x: 2 }

const props = [
  place('table', 'coffee_table', 13, 8, { yaw: 0, solid: 'legs' }),
  place('armchair', 'armchair', 25, 22, { yaw: -2.2 }),
  place('books-1', 'books', LOUNGE_RAMP.x, LOUNGE_RAMP.top - 0.9, { size: 0.52, solid: 'box' }),
  place('duck', 'duck', -5, 1, { yaw: 0.7 }),
  place('books-2', 'books', -17.5, 14, { yaw: 1.2 }),
  place('baseball', 'baseball', 6, 13, { yaw: 1 }),
  place('plant', 'plant', 5, 31, { yaw: 0.3 }),
  place('stool', 'stool', -20, -18, { yaw: 0.6, solid: 'legs' }),
]

const { x, top, foot, height } = LOUNGE_RAMP
const boxes: StaticBox[] = [
  roomFloor(room, 'wood'),
  ...roomWalls(room),
  { id: 'roll-top', centre: [x, height - 0.05, top - 1], half: [1.2, 0.05, 1], surface: 'plank', skin: 'plywood' },
  rampBox('roll-ramp', top, foot, height, 0, x, [1.2, 0.05], 'plank', 0, undefined, 'plywood'),
  rampBox('roll-rail-l', top, foot, height, 0, x + 1.26, [0.06, 0.08], 'plank', 0.1, 'wall', 'toy'),
  rampBox('roll-rail-r', top, foot, height, 0, x - 1.26, [0.06, 0.08], 'plank', 0.1, 'wall', 'toy'),
  { id: 'roll-back', centre: [x, height + 0.15, top - 2.05], half: [1.2, 0.15, 0.05], surface: 'plank', solid: 'wall', skin: 'toy' },
  { id: 'roll-leg', centre: [x, 0.33, -32], half: [0.9, 0.33, 0.25], surface: 'plank', solid: 'prop', skin: 'planks' },
  ...props.flatMap(item => item.boxes),
]

/** Marks every ten metres down the floor, so you can see how far the car has got. */
const marks = [10, 20, 30, 40, 50, 60, 70].map(distance => ({ id: `mark-${distance}`, points: [[x + 1.5, foot + distance], [x - 1.5, foot + distance]] as const, width: 0.1, colour: distance % 50 === 0 ? '#ffd21f' : '#ffffff' }))

/** The living room: a race track taped to the floorboards, and a long clear floor to see how far a car will roll. */
export const LOUNGE: EnvironmentDefinition = {
  id: 'lounge',
  name: 'Living room',
  version: 1,
  look: { sky: '#efe4d8', ground: '#b99a78' },
  ground: { skin: 'planks', repeat: 6, strength: 0.4 },
  room,
  boxes,
  props: props.map(item => item.prop),
  loose: brickStack('stack', -8, 28, 4),
  lines: [...courseLines('gp', LOUNGE_COURSE, '#19c6e6'), ...marks],
  decor: [],
}
