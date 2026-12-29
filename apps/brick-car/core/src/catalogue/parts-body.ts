import type { PartDefinition } from '../types'
import { allCells, block, box } from './helpers'

/**
 * Bodywork. Stepped solids stand in for a slope: they give the placement overlap check, the airflow estimate and the
 * collider a shape that falls away, without a mesh-accurate collider. The picture is drawn smooth from `shape`.
 * Every slope falls towards its own front (z = 0).
 */
export const BODY: readonly PartDefinition[] = [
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
  block('slope_narrow', 'shaped', 'Slope narrow', 1, 3, 2, {
    shape: 'slope',
    solids: [box([0, 0, 0], [1, 1, 2]), box([0, 1, 1], [1, 2, 1])],
    studs: [[0, 1]],
  }),
  block('slope_wide', 'shaped', 'Slope wide', 4, 3, 2, {
    shape: 'slope',
    solids: [box([0, 0, 0], [4, 1, 2]), box([0, 1, 1], [4, 2, 1])],
    studs: [[0, 1], [1, 1], [2, 1], [3, 1]],
  }),
  block('slope_bonnet', 'shaped', 'Bonnet slope', 4, 3, 4, {
    shape: 'slope',
    solids: [box([0, 0, 0], [4, 1, 4]), box([0, 1, 1], [4, 1, 3]), box([0, 2, 2], [4, 1, 2])],
    studs: allCells(4, 4).filter(([, z]) => z >= 2),
  }),
  block('slope_steep', 'shaped', 'Steep slope', 2, 6, 2, {
    shape: 'slope',
    solids: [box([0, 0, 0], [2, 3, 2]), box([0, 3, 1], [2, 3, 1])],
    studs: [[0, 1], [1, 1]],
  }),
  block('cheese_1x1', 'shaped', 'Mini slope', 1, 2, 1, { shape: 'slope', solids: [box([0, 0, 0], [1, 1, 1]), box([0, 1, 0], [1, 1, 1])], studs: null, density: 0.6 }),
  block('cheese_2x1', 'shaped', 'Mini slope wide', 2, 2, 1, { shape: 'slope', solids: [box([0, 0, 0], [2, 1, 1]), box([0, 1, 0], [2, 1, 1])], studs: null, density: 0.6 }),
  block('ridge_2x2', 'shaped', 'Roof ridge', 2, 3, 2, { shape: 'ridge', solids: [box([0, 0, 0], [2, 2, 2]), box([0, 2, 0], [2, 1, 2])], studs: null, density: 0.6 }),
  block('slope_under', 'shaped', 'Under slope', 2, 3, 2, {
    shape: 'slope_inverted',
    solids: [box([0, 0, 1], [2, 2, 1]), box([0, 2, 0], [2, 1, 2])],
    sockets: [[0, 1], [1, 1]],
  }),
  block('slope_under_long', 'shaped', 'Under slope long', 2, 3, 4, {
    shape: 'slope_inverted',
    solids: [box([0, 0, 2], [2, 1, 2]), box([0, 1, 1], [2, 1, 3]), box([0, 2, 0], [2, 1, 4])],
    sockets: [[0, 2], [1, 2], [0, 3], [1, 3]],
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
  block('curve_bonnet', 'shaped', 'Curved bonnet', 4, 3, 4, {
    shape: 'curve',
    solids: [box([0, 0, 0], [4, 2, 4]), box([0, 2, 1], [4, 1, 3])],
    studs: allCells(4, 4).filter(([, z]) => z >= 3),
    density: 0.8,
  }),
  block('curve_smooth', 'shaped', 'Smooth curve', 2, 2, 4, {
    shape: 'curve',
    solids: [box([0, 0, 0], [2, 1, 4]), box([0, 1, 1], [2, 1, 3])],
    studs: null,
    density: 0.8,
  }),
  block('nose_4x3', 'shaped', 'Racing nose', 4, 3, 3, {
    shape: 'nose',
    solids: [box([0, 0, 1], [4, 2, 2]), box([1, 0, 0], [2, 2, 1]), box([0, 2, 2], [4, 1, 1])],
    studs: [[0, 2], [1, 2], [2, 2], [3, 2]],
    sockets: [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2]],
    density: 0.8,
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
  block('wing_left', 'shaped', 'Wing plate left', 3, 1, 4, {
    shape: 'wing_left',
    solids: [box([2, 0, 0], [1, 1, 4]), box([1, 0, 1], [1, 1, 3]), box([0, 0, 3], [1, 1, 1])],
    studs: [[2, 0], [2, 1], [2, 2], [2, 3], [1, 2], [1, 3], [0, 3]],
    sockets: [[2, 0], [2, 1], [2, 2], [2, 3], [1, 2], [1, 3], [0, 3]],
  }),
  block('wing_right', 'shaped', 'Wing plate right', 3, 1, 4, {
    shape: 'wing_right',
    solids: [box([0, 0, 0], [1, 1, 4]), box([1, 0, 1], [1, 1, 3]), box([2, 0, 3], [1, 1, 1])],
    studs: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]],
    sockets: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]],
  }),
  block('arch_1x4', 'shaped', 'Arch', 1, 3, 4, {
    shape: 'arch',
    solids: [box([0, 0, 0], [1, 2, 1]), box([0, 0, 3], [1, 2, 1]), box([0, 2, 0], [1, 1, 4])],
    sockets: [[0, 0], [0, 3]],
  }),
  block('mudguard', 'shaped', 'Mudguard', 2, 3, 4, {
    shape: 'mudguard',
    solids: [box([0, 0, 0], [2, 1, 1]), box([0, 0, 3], [2, 1, 1]), box([0, 1, 0], [2, 2, 4])],
    studs: [[0, 1], [1, 1], [0, 2], [1, 2]],
    sockets: [[0, 0], [1, 0], [0, 3], [1, 3]],
    density: 0.7,
  }),
  block('dome_2x2', 'shaped', 'Dome', 2, 3, 2, { shape: 'dome', studs: null, density: 0.6 }),
  block('cone_1x1', 'shaped', 'Cone small', 1, 3, 1, { shape: 'cone', density: 0.6 }),
  block('cone_2x2', 'shaped', 'Cone', 2, 6, 2, { shape: 'cone', studs: null, density: 0.5 }),
]

/** Glass. Light, see-through, and worth having: it closes a hole the air would otherwise catch. */
export const WINDOWS: readonly PartDefinition[] = [
  block('windscreen', 'window', 'Windscreen', 4, 5, 2, {
    shape: 'windscreen',
    solids: [box([0, 0, 0], [4, 2, 2]), box([0, 2, 1], [4, 3, 1])],
    studs: [[0, 1], [1, 1], [2, 1], [3, 1]],
    materialSlots: ['body', 'glass'],
    density: 0.5,
  }),
  block('windscreen_small', 'window', 'Windscreen small', 2, 4, 2, {
    shape: 'windscreen',
    solids: [box([0, 0, 0], [2, 2, 2]), box([0, 2, 1], [2, 2, 1])],
    studs: [[0, 1], [1, 1]],
    materialSlots: ['body', 'glass'],
    density: 0.5,
  }),
  block('window_1x2', 'window', 'Window small', 1, 5, 2, { shape: 'side_window', materialSlots: ['body', 'glass'], density: 0.4 }),
  block('window_1x4', 'window', 'Window', 1, 5, 4, { shape: 'side_window', materialSlots: ['body', 'glass'], density: 0.4 }),
  block('canopy', 'window', 'Bubble canopy', 2, 4, 4, {
    shape: 'canopy',
    solids: [box([0, 0, 0], [2, 2, 4]), box([0, 2, 1], [2, 2, 2])],
    studs: null,
    materialSlots: ['body', 'glass'],
    density: 0.4,
  }),
]
