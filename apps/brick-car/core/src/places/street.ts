import type { Course } from '../course'
import type { EnvironmentDefinition, StaticBox } from '../environment'
import type { RoomPhoto } from '../room'
import { courseLines } from '../course'
import { roomFloor, roomWalls } from '../room'
import { brickStack, MODEL_SIZES, place, TOY_SCALE } from './models'
import { landing, slide } from './slopes'

const room: RoomPhoto = {
  photo: 'street',
  at: [0, 0],
  height: 20,
  facing: 225,
  outline: [
    [0, 9],
    [10, 11.2],
    [25, 13],
    [40, 13.8],
    [60, 13.6],
    [78, 12.2],
    [80, 13.6],
    [84, 14.8],
    [92, 16.6],
    [98, 21.4],
    [103, 22.4],
    [107, 20.6],
    [117, 17],
    [118.5, 14.6],
    [124, 15.4],
    [133, 15.6],
    [145, 16.4],
    [158, 16.6],
    [161, 15.4],
    [165, 10],
    [170, 6.6],
    [178, 4.8],
    [184, 6.8],
    [190, 9.2],
    [200, 11.6],
    [210, 12.9],
    [225, 13.6],
    [240, 13.7],
    [255, 12.9],
    [270, 11.4],
    [277.5, 10.8],
    [278, 20],
    [285, 21],
    [292, 21.6],
    [302, 21.4],
    [315, 20.9],
    [330, 18.8],
    [345, 14.8],
  ],
  ceiling: 320,
  tint: [1.2, 1.06, 0.86],
  sun: { across: 172, up: 38, colour: '#ffe2c0', strength: 2.6 },
}

export const STREET_COURSE: Course = {
  points: [[24, 8], [24, 28], [18, 41], [6, 44], [0, 35], [2, 25], [-6, 19], [-16, 23], [-22, 14], [-18, 3], [-6, -1], [10, -2]],
  width: 5,
}

/** The soapbox hill: a wide board down off the crates, four cars across. */
export const DERBY = slide('derby', { x: -33, top: -52, height: 5.4, angle: 0.3, curve: 12, half: 4 })
export const DERBY_FINISH = -15
/** The ski jump: a long steep run down, a lip well off the ground, and a slope to land on. No motor needed. */
export const SKI = slide('ski', { x: -9, top: -58, height: 9, angle: 0.52, curve: 14, half: 1.5, base: 1.8, lip: { angle: 0.3, curve: 10 } })
/** The gap jump: a shorter run down, but with the motor on, over a gap full of bricks. */
export const LEAP = slide('leap', { x: 13, top: -56, height: 5, angle: 0.36, curve: 12, half: 1.5, base: 1, lip: { angle: 0.42, curve: 8 } })
export const LEAP_GAP = 2.6

/** How big a crate has to be for its lid to reach this high. */
const crateFor = (height: number) => (height - 0.1) / (MODEL_SIZES.wood_crate[1] * TOY_SCALE)

const props = [
  place('hydrant', 'hydrant', 36, 21, { yaw: 1.2 }),
  place('barrier-1', 'barrier', 9, 32, { yaw: 0.5, size: 0.6 }),
  place('barrier-2', 'barrier', -10, 9, { yaw: -0.2, size: 0.6 }),
  place('crate-1', 'wood_crate', 13, 14, { yaw: 0.4 }),
  place('barrel-1', 'barrel', -27, 26, { yaw: 1 }),
  place('cardboard', 'cardboard', 24, 46, { yaw: 0.2 }),
  // What the hills stand on.
  place('derby-crate', 'wood_crate', DERBY.spec.x, DERBY.spec.top - 2.4, { size: crateFor(DERBY.spec.height), solid: 'none' }),
  place('ski-crate', 'wood_crate', SKI.spec.x, SKI.spec.top - 3.6, { size: crateFor(SKI.spec.height), solid: 'none' }),
  place('leap-crate', 'wood_crate', LEAP.spec.x, LEAP.spec.top - 1.9, { size: crateFor(LEAP.spec.height), solid: 'none' }),
]

const boxes: StaticBox[] = [
  roomFloor(room, 'tarmac'),
  ...roomWalls(room),
  ...DERBY.boxes,
  ...SKI.boxes,
  ...landing('ski-land', SKI.spec.x, SKI.lipZ + 1.2, 2, 13, 2.4),
  ...LEAP.boxes,
  ...landing('leap-land', LEAP.spec.x, LEAP.lipZ + LEAP_GAP, 1.1, 7, 2),
  ...props.flatMap(item => item.boxes),
]

/** Marks every two metres past a take-off, brighter every ten. */
function jumpMarks(id: string, x: number, lipZ: number) {
  return [2, 4, 6, 8, 10, 12].map(distance => ({ id: `${id}-${distance}`, points: [[x + 1.6, lipZ + distance], [x - 1.6, lipZ + distance]] as const, width: 0.1, colour: distance % 10 === 0 ? '#ffd21f' : '#ffffff' }))
}

/** The street outside at sunset: a race on the tarmac, a hill for soapboxes and two big jumps. */
export const STREET: EnvironmentDefinition = {
  id: 'street',
  name: 'Street',
  version: 1,
  look: { sky: '#8fa6d6', ground: '#5d6472' },
  ground: { skin: 'concrete', repeat: 4, strength: 0.5 },
  room,
  boxes,
  props: props.map(item => item.prop),
  loose: [...brickStack('stack', -2, 8, 4),
    // Something in the gap to clear.
    ...[0.7, 1.7].flatMap((past, index) => brickStack(`hurdle-${index}`, LEAP.spec.x, LEAP.lipZ + past, 3)), { id: 'football', kind: 'ball', at: [-14, 1.375, 12], half: [1.375, 1.375, 1.375], mass: 0.35, colour: 'white' }],
  lines: [
    ...courseLines('street', STREET_COURSE, '#ffffff'),
    { id: 'derby-finish', points: [[DERBY.spec.x + DERBY.spec.half, DERBY_FINISH], [DERBY.spec.x - DERBY.spec.half, DERBY_FINISH]], width: 0.6, colour: '#ffffff', chequered: true },
    ...jumpMarks('ski', SKI.spec.x, SKI.lipZ),
    ...jumpMarks('leap', LEAP.spec.x, LEAP.lipZ),
  ],
  decor: [],
}
