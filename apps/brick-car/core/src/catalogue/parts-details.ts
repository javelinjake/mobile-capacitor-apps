import type { PartDefinition } from '../types'
import { block, box, MASS_PER_CELL } from './helpers'

/** Engines, pipes and lights. For looks and weight: the motor's power is the same whatever is bolted on. */
export const POWER: readonly PartDefinition[] = [
  block('engine_v8', 'power', 'Big engine', 2, 4, 3, { shape: 'engine', studs: null, density: 1.6, materialSlots: ['body', 'metal'] }),
  block('exhaust_side', 'power', 'Side pipe', 1, 2, 4, { shape: 'exhaust', studs: null, density: 0.8, materialSlots: ['metal'] }),
  block('exhaust_stack', 'power', 'Upright pipe', 1, 6, 1, { shape: 'exhaust', studs: null, density: 0.6, materialSlots: ['metal'] }),
  block('jet', 'power', 'Jet', 2, 4, 4, { shape: 'jet', studs: null, density: 1.1, materialSlots: ['body', 'metal', 'glow'] }),
  block('scoop', 'power', 'Air scoop', 2, 3, 2, { shape: 'scoop', studs: null, density: 0.6 }),
  block('headlight', 'power', 'Headlight', 1, 3, 1, { shape: 'headlight', materialSlots: ['body', 'glow'] }),
  block('headlight_flat', 'power', 'Lamp', 1, 1, 1, { shape: 'headlight', studs: null, materialSlots: ['body', 'glow'] }),
  block('tail_light', 'power', 'Tail light', 1, 1, 2, { shape: 'tail_light', studs: null, materialSlots: ['glow'] }),
  block('light_bar', 'power', 'Light bar', 4, 2, 1, { shape: 'light_bar', studs: null, density: 0.6, materialSlots: ['body', 'glow'] }),
]

const spoiler = block('spoiler', 'detail', 'Spoiler', 4, 6, 2, {
  shape: 'spoiler',
  solids: [box([0, 0, 0], [1, 4, 1]), box([3, 0, 0], [1, 4, 1]), box([0, 4, 0], [4, 2, 2])],
  studs: null,
  sockets: [[0, 0], [3, 0]],
  density: 0.7,
})
spoiler.aero = { dragArea: 0.03, downforce: 0.09 }

const lip = block('spoiler_lip', 'detail', 'Lip spoiler', 4, 2, 1, { shape: 'spoiler', studs: null, density: 0.6 })
lip.aero = { dragArea: 0.012, downforce: 0.035 }

const wide = block('spoiler_wide', 'detail', 'Wide wing', 6, 7, 2, {
  shape: 'spoiler',
  solids: [box([1, 0, 0], [1, 5, 1]), box([4, 0, 0], [1, 5, 1]), box([0, 5, 0], [6, 2, 2])],
  studs: null,
  sockets: [[1, 0], [4, 0]],
  density: 0.7,
})
wide.aero = { dragArea: 0.05, downforce: 0.14 }

const frontWing = block('front_wing', 'detail', 'Front wing', 6, 1, 2, { shape: 'spoiler', studs: null, density: 0.7 })
frontWing.aero = { dragArea: 0.015, downforce: 0.05 }

export const DETAILS: readonly PartDefinition[] = [
  spoiler,
  lip,
  wide,
  frontWing,
  block('bumper', 'detail', 'Bumper', 4, 2, 1, { shape: 'bumper', studs: null, density: 0.8 }),
  block('bull_bar', 'detail', 'Bull bar', 4, 4, 1, { shape: 'bull_bar', studs: null, density: 0.5, materialSlots: ['metal'] }),
  block('cockpit', 'detail', 'Cockpit', 2, 3, 3, {
    shape: 'cockpit',
    solids: [box([0, 0, 0], [2, 2, 3]), box([0, 2, 0], [2, 1, 2])],
    studs: [[0, 0], [1, 0]],
    materialSlots: ['body', 'glass'],
    density: 0.7,
  }),
  block('seat', 'detail', 'Seat', 2, 5, 2, {
    shape: 'seat',
    solids: [box([0, 0, 0], [2, 2, 2]), box([0, 2, 1], [2, 3, 1])],
    studs: null,
    density: 0.5,
  }),
  block('driver', 'detail', 'Driver', 2, 9, 2, {
    shape: 'driver',
    solids: [box([0, 0, 0], [2, 2, 2]), box([0, 2, 1], [2, 7, 1])],
    studs: null,
    density: 0.5,
  }),
  block('steering_wheel', 'detail', 'Steering wheel', 1, 3, 1, { shape: 'steering', studs: null, density: 0.4 }),
  block('roll_cage', 'detail', 'Roll cage', 4, 9, 4, {
    shape: 'roll_cage',
    solids: [
      box([0, 0, 0], [1, 8, 1]),
      box([3, 0, 0], [1, 8, 1]),
      box([0, 0, 3], [1, 8, 1]),
      box([3, 0, 3], [1, 8, 1]),
      box([0, 8, 0], [4, 1, 4]),
    ],
    studs: null,
    sockets: [[0, 0], [3, 0], [0, 3], [3, 3]],
    density: 0.6,
    materialSlots: ['metal'],
  }),
  block('fin', 'detail', 'Tail fin', 1, 5, 3, {
    shape: 'fin',
    solids: [box([0, 0, 0], [1, 2, 3]), box([0, 2, 1], [1, 3, 2])],
    studs: null,
    density: 0.5,
  }),
  block('mirrors', 'detail', 'Wing mirror', 1, 2, 1, { shape: 'mirror', studs: null, density: 0.4, materialSlots: ['body', 'metal'] }),
  block('aerial', 'detail', 'Aerial', 1, 9, 1, { shape: 'aerial', studs: null, mass: 0.004, solids: [box([0, 0, 0], [1, 1, 1])], materialSlots: ['metal'] }),
  /** The dense piece: the same size as a 2×2 brick and about four times the mass. */
  block('ballast', 'detail', 'Ballast', 2, 3, 2, { shape: 'ballast', mass: 2 * 3 * 2 * 2 * MASS_PER_CELL * 4 }),
  block('ballast_small', 'detail', 'Ballast small', 2, 1, 2, { shape: 'ballast', mass: 2 * 2 * 2 * MASS_PER_CELL * 4 }),
]
