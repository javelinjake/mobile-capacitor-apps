import type { PartDefinition } from '../types'
import { allCells, block, box, MASS_PER_CELL } from './helpers'

const brick = (w: number, d: number) => block(`brick_${w}x${d}`, 'brick', `Brick ${w}×${d}`, w, 3, d)
const plate = (w: number, d: number) => block(`plate_${w}x${d}`, 'plate', `Plate ${w}×${d}`, w, 1, d)
const beam = (d: number) => block(`beam_1x${d}`, 'beam', `Beam 1×${d}`, 1, 2, d, { density: 0.8 })

const bricks = [brick(1, 1), brick(1, 2), brick(1, 3), brick(1, 4), brick(2, 2), brick(2, 3), brick(2, 4), brick(2, 6)]
const plates = [plate(1, 2), plate(1, 4), plate(2, 2), plate(2, 4), plate(2, 6), plate(4, 6)]
const beams = [beam(4), beam(6), beam(8), beam(12)]

/**
 * Stepped solids stand in for a slope: they give the placement overlap check, the airflow estimate and the
 * collider a shape that falls away, without a mesh-accurate collider.
 */
const shaped: PartDefinition[] = [
  block('slope_short', 'shaped', 'Slope short', 2, 3, 2, {
    shape: 'slope',
    solids: [box([0, 0, 0], [2, 1, 2]), box([0, 1, 1], [2, 2, 1])],
    studs: [[0, 1], [1, 1]],
  }),
  block('slope_long', 'shaped', 'Slope long', 2, 3, 4, {
    shape: 'slope',
    solids: [box([0, 0, 0], [2, 1, 4]), box([0, 1, 1], [2, 1, 3]), box([0, 2, 2], [2, 1, 2])],
    studs: [[0, 2], [1, 2], [0, 3], [1, 3]],
  }),
  block('wedge_left', 'shaped', 'Wedge left', 2, 3, 3, {
    shape: 'wedge_left',
    solids: [box([0, 0, 0], [1, 1, 3]), box([1, 0, 0], [1, 3, 3])],
    studs: [[1, 0], [1, 1], [1, 2]],
  }),
  block('wedge_right', 'shaped', 'Wedge right', 2, 3, 3, {
    shape: 'wedge_right',
    solids: [box([1, 0, 0], [1, 1, 3]), box([0, 0, 0], [1, 3, 3])],
    studs: [[0, 0], [0, 1], [0, 2]],
  }),
  block('curve_short', 'shaped', 'Curve short', 2, 3, 2, {
    shape: 'curve',
    solids: [box([0, 0, 0], [2, 2, 2]), box([0, 2, 1], [2, 1, 1])],
    studs: [[0, 1], [1, 1]],
  }),
  block('curve_long', 'shaped', 'Curve long', 2, 3, 4, {
    shape: 'curve',
    solids: [box([0, 0, 0], [2, 1, 4]), box([0, 1, 0], [2, 1, 3]), box([0, 2, 1], [2, 1, 3])],
    studs: [[0, 1], [1, 1], [0, 2], [1, 2], [0, 3], [1, 3]],
  }),
]

function chassis(id: string, label: string, depth: number) {
  return block(id, 'fitting', label, 4, 2, depth, { shape: 'chassis', density: 1.1 })
}

const wheelMount = block('wheel_mount', 'fitting', 'Wheel mount', 1, 3, 1, { shape: 'mount' })
wheelMount.axleSockets = [
  { cell: [0, 1, 0], dir: 'px' },
  { cell: [0, 1, 0], dir: 'nx' },
]

const axleBeam = block('axle_beam', 'fitting', 'Axle beam', 4, 3, 1, { shape: 'axle_beam', density: 0.9 })
axleBeam.axleSockets = [
  { cell: [0, 1, 0], dir: 'nx' },
  { cell: [3, 1, 0], dir: 'px' },
]

const fittings = [chassis('chassis_short', 'Chassis short', 8), chassis('chassis_long', 'Chassis long', 12), wheelMount, axleBeam]

function wheel(id: string, label: string, width: number, radius: number, tyre: 'small' | 'road' | 'wide' | 'offroad', mass: number): PartDefinition {
  const part = block(id, 'wheel', label, width, 1, 1, { shape: 'wheel', studs: null, sockets: null, structural: false, mass, materialSlots: ['hub', 'tyre'] })
  part.axlePeg = { cell: [0, 0, 0], dir: 'nx' }
  part.wheel = { radius, width: width * 0.1, tyre }
  return part
}

const wheels = [
  wheel('wheel_small', 'Wheel small', 1, 0.1, 'small', 0.03),
  wheel('wheel_road', 'Wheel road', 1, 0.14, 'road', 0.05),
  wheel('wheel_wide', 'Wheel wide', 2, 0.14, 'wide', 0.07),
  wheel('wheel_offroad', 'Wheel off-road', 2, 0.18, 'offroad', 0.09),
]

const spoiler = block('spoiler', 'detail', 'Spoiler', 4, 6, 2, {
  shape: 'spoiler',
  solids: [box([0, 0, 0], [1, 4, 1]), box([3, 0, 0], [1, 4, 1]), box([0, 4, 0], [4, 2, 2])],
  studs: null,
  sockets: [[0, 0], [3, 0]],
  density: 0.7,
})
spoiler.aero = { dragArea: 0.03, downforce: 0.09 }

const bumper = block('bumper', 'detail', 'Bumper', 4, 2, 1, { shape: 'bumper', studs: null, density: 0.8 })

const cockpit = block('cockpit', 'detail', 'Cockpit', 2, 3, 3, {
  shape: 'cockpit',
  solids: [box([0, 0, 0], [2, 2, 3]), box([0, 2, 0], [2, 1, 2])],
  studs: [[0, 0], [1, 0]],
  materialSlots: ['body', 'glass'],
  density: 0.7,
})

/** The dense piece: the same size as a 2×2 brick and about four times the mass. */
const ballast = block('ballast', 'detail', 'Ballast', 2, 3, 2, { shape: 'ballast', mass: 2 * 3 * 2 * 2 * MASS_PER_CELL * 4 })

const details = [spoiler, bumper, cockpit, ballast]

export const PARTS: readonly PartDefinition[] = [...bricks, ...plates, ...beams, ...shaped, ...fittings, ...wheels, ...details]

export { allCells }
