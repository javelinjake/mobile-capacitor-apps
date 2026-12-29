import type { PartDefinition, WheelSpec } from '../types'
import { block } from './helpers'

function chassis(id: string, label: string, width: number, depth: number) {
  return block(id, 'fitting', label, width, 2, depth, { shape: 'chassis', density: 1.1 })
}

/** A cross piece with a wheel socket at each end. */
function axle(id: string, label: string, width: number) {
  const part = block(id, 'fitting', label, width, 3, 1, { shape: 'axle_beam', density: 0.9 })
  part.axleSockets = [
    { cell: [0, 1, 0], dir: 'nx' },
    { cell: [width - 1, 1, 0], dir: 'px' },
  ]
  return part
}

/** One wheel socket each side, `drop` plates below the car. Longer ones lift the car higher. */
function mount(id: string, label: string, height: number) {
  const part = block(id, 'fitting', label, 1, height, 1, { shape: 'mount' })
  part.axleSockets = [
    { cell: [0, 1, 0], dir: 'px' },
    { cell: [0, 1, 0], dir: 'nx' },
  ]
  return part
}

export const FITTINGS: readonly PartDefinition[] = [
  chassis('chassis_short', 'Chassis short', 4, 8),
  chassis('chassis_long', 'Chassis long', 4, 12),
  chassis('chassis_mini', 'Chassis mini', 4, 6),
  chassis('chassis_wide', 'Chassis wide', 6, 12),
  chassis('chassis_slim', 'Chassis slim', 2, 12),
  mount('wheel_mount', 'Wheel mount', 3),
  mount('wheel_mount_tall', 'Tall wheel mount', 6),
  axle('axle_beam', 'Axle beam', 4),
  axle('axle_beam_narrow', 'Axle narrow', 2),
  axle('axle_beam_wide', 'Axle wide', 6),
]

function wheel(id: string, label: string, width: number, radius: number, tyre: WheelSpec['tyre'], mass: number, rim: WheelSpec['rim']): PartDefinition {
  const part = block(id, 'wheel', label, width, 1, 1, { shape: 'wheel', studs: null, sockets: null, structural: false, mass, materialSlots: ['hub', 'tyre'] })
  part.axlePeg = { cell: [0, 0, 0], dir: 'nx' }
  part.wheel = { radius, width: width * 0.1, tyre, rim }
  return part
}

export const WHEELS: readonly PartDefinition[] = [
  wheel('wheel_small', 'Wheel small', 1, 0.1, 'small', 0.03, 'disc'),
  wheel('wheel_road', 'Wheel road', 1, 0.14, 'road', 0.05, 'spokes'),
  wheel('wheel_wide', 'Wheel wide', 2, 0.14, 'wide', 0.07, 'spokes'),
  wheel('wheel_offroad', 'Wheel off-road', 2, 0.18, 'offroad', 0.09, 'dish'),
  wheel('wheel_slick', 'Racing slick', 2, 0.14, 'slick', 0.06, 'spokes'),
  wheel('wheel_drag', 'Drag slick', 2, 0.18, 'slick', 0.1, 'dish'),
  wheel('wheel_cart', 'Cart wheel', 1, 0.16, 'thin', 0.03, 'wire'),
  wheel('wheel_cart_big', 'Cart wheel big', 1, 0.2, 'thin', 0.045, 'wire'),
  wheel('wheel_monster', 'Monster wheel', 2, 0.24, 'offroad', 0.14, 'dish'),
  wheel('wheel_mini', 'Mini wheel', 1, 0.08, 'small', 0.02, 'disc'),
]
