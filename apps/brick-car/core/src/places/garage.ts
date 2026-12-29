import type { EnvironmentDefinition, StaticBox } from '../environment'
import type { RoomPhoto } from '../room'
import { roomFloor, roomWalls } from '../room'
import { brickPins, MODEL_SIZES, place, TOY_SCALE } from './models'

const room: RoomPhoto = {
  photo: 'garage',
  at: [0, 0],
  height: 11,
  facing: 130,
  outline: [
    [0, 17.8],
    [5, 15],
    [10, 12.4],
    [20, 12.6],
    [40, 12.8],
    [55, 12.8],
    [65, 12.3],
    [78, 10.6],
    [91, 8.6],
    [97, 8.4],
    [101, 8],
    [130, 8.8],
    [157, 8.2],
    [160, 8],
    [175, 7],
    [192, 5.6],
    [197, 5.4],
    [215, 5.8],
    [235, 6.4],
    [245, 9.4],
    [252, 10.4],
    [255.5, 13.4],
    [262, 14.6],
    [270, 15.6],
    [278, 19],
    [285.5, 20],
    [287.5, 24],
    [292, 24.8],
    [298, 24],
    [300, 24.4],
    [306, 24.8],
    [309.5, 25],
    [316, 26.4],
    [320.5, 25.8],
    [321, 24],
    [331, 25],
    [342, 22.4],
    [350, 20.4],
  ],
  ceiling: 40,
  tint: [1.02, 1.05, 1.62],
  sun: { across: 238, up: 55, colour: '#fff2cf', strength: 2.4 },
}

/** Where the crash wall's face is, and the marked spot cars are dropped on. */
export const CRASH = { x: 0, wallZ: 14 }
export const DROP = { x: -13, z: 2 }
export const SMASH = { x: 13, startZ: -13, z: -1 }
/** Ten towers to drive into. */
export const TOWERS = brickPins('tower', SMASH.x, SMASH.z, 4, 3, 5)

const props = [
  // Half the size of a real road barrier, and still far bigger than any car.
  place('crash-wall', 'barrier', CRASH.x, CRASH.wallZ + MODEL_SIZES.barrier[2] * TOY_SCALE * 0.25, { size: 0.5 }),
  place('tyre', 'tyre', -7, 22, { lying: true, yaw: 0.3 }),
  place('toolbox', 'toolbox', -22, 11, { yaw: 0.6 }),
  place('drill', 'drill', 21, 1, { yaw: 0.9 }),
  place('barrel', 'barrel', 25, 20, { yaw: 0.3 }),
  place('crate', 'crate', 9, 25, { yaw: -0.3 }),
  place('cardboard', 'cardboard', -21, -5, { yaw: 0.4 }),
  place('tin-1', 'tin', -9, 14, { yaw: 1 }),
  place('tin-2', 'tin', -7.4, 15, { yaw: 2.4 }),
]

const boxes: StaticBox[] = [
  roomFloor(room, 'concrete'),
  ...roomWalls(room),
  ...props.flatMap(item => item.boxes),
]

function ring(id: string, radius: number, colour: string, width: number) {
  return {
    id,
    points: Array.from({ length: 40 }, (_, index) => [DROP.x + Math.cos(index / 20 * Math.PI) * radius, DROP.z + Math.sin(index / 20 * Math.PI) * radius] as const),
    width,
    colour,
    closed: true,
  }
}

/** The garage: the crash lab. A concrete wall, a target to be dropped on, and towers of bricks to drive into. */
export const GARAGE: EnvironmentDefinition = {
  id: 'garage',
  name: 'Garage',
  version: 1,
  look: { sky: '#d8b25a', ground: '#8f8248' },
  ground: { skin: 'concrete', repeat: 5, strength: 0.8 },
  room,
  boxes,
  props: props.map(item => item.prop),
  loose: TOWERS,
  lines: [
    { id: 'crash-l', points: [[CRASH.x + 1.2, -6], [CRASH.x + 1.2, CRASH.wallZ]], width: 0.12, colour: '#ffd21f' },
    { id: 'crash-r', points: [[CRASH.x - 1.2, -6], [CRASH.x - 1.2, CRASH.wallZ]], width: 0.12, colour: '#ffd21f' },
    ring('drop-outer', 2.4, '#ff3355', 0.16),
    ring('drop-inner', 1.2, '#ffffff', 0.12),
    { id: 'smash-l', points: [[SMASH.x + 2, SMASH.startZ - 1], [SMASH.x + 2, SMASH.z - 2]], width: 0.12, colour: '#ff7a1a' },
    { id: 'smash-r', points: [[SMASH.x - 2, SMASH.startZ - 1], [SMASH.x - 2, SMASH.z - 2]], width: 0.12, colour: '#ff7a1a' },
  ],
  decor: [],
}
