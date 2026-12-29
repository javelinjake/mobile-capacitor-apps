import type { CarDocument, PartInstance, Yaw } from './types'
import { getDefinition } from './catalogue'
import { createEmptyCar, withDerivedConnections } from './documents'
import { findPlacements } from './placement'

export type StarterId = 'racer' | 'buggy' | 'soapbox' | 'monster' | 'hotrod' | 'formula'

export interface StarterInfo {
  id: StarterId
  name: string
  tagline: string
}

export const STARTERS: readonly StarterInfo[] = [
  { id: 'racer', name: 'Racer', tagline: 'Low and quick' },
  { id: 'buggy', name: 'Buggy', tagline: 'Ready for mud' },
  { id: 'soapbox', name: 'Soapbox', tagline: 'Rolls for ever, no motor' },
  { id: 'monster', name: 'Monster', tagline: 'Drives over anything' },
  { id: 'hotrod', name: 'Hot rod', tagline: 'All engine' },
  { id: 'formula', name: 'Single seater', tagline: 'Sticks to the road' },
]

interface Piece {
  def: string
  at: [number, number, number]
  colour: string
  yaw?: Yaw
}

interface Recipe {
  pieces: Piece[]
  wheels: { front: string, rear: string, colour: string }
  /** Which axles the motor turns. The front one always steers. */
  drives: { front: boolean, rear: boolean }
}

/** Every starter faces z = 0, the way slopes fall by default, so a slope put on the front needs no turning. */
const FORWARD = [0, -1] as const

const RECIPES: Record<StarterId, Recipe> = {
  racer: {
    pieces: [
      { def: 'chassis_short', at: [1, 3, 0], colour: 'blue' },
      { def: 'axle_beam', at: [1, 0, 1], colour: 'grey' },
      { def: 'axle_beam', at: [1, 0, 6], colour: 'grey' },
      { def: 'slope_wide', at: [1, 5, 0], colour: 'blue' },
      { def: 'brick_2x4', at: [1, 5, 2], colour: 'white' },
      { def: 'brick_2x4', at: [3, 5, 2], colour: 'white' },
      { def: 'cockpit', at: [2, 8, 3], colour: 'blue' },
      { def: 'brick_2x4', at: [1, 5, 6], colour: 'white', yaw: 1 },
      { def: 'spoiler', at: [1, 8, 6], colour: 'blue' },
    ],
    wheels: { front: 'wheel_road', rear: 'wheel_road', colour: 'chrome' },
    drives: { front: false, rear: true },
  },
  buggy: {
    pieces: [
      { def: 'chassis_short', at: [1, 3, 0], colour: 'teal' },
      { def: 'axle_beam', at: [1, 0, 1], colour: 'grey' },
      { def: 'axle_beam', at: [1, 0, 6], colour: 'grey' },
      { def: 'bumper', at: [1, 5, 0], colour: 'teal' },
      { def: 'plate_4x6', at: [1, 5, 1], colour: 'orange' },
      { def: 'slope_wide', at: [1, 6, 1], colour: 'orange' },
      { def: 'brick_2x4', at: [1, 6, 3], colour: 'orange' },
      { def: 'brick_2x4', at: [3, 6, 3], colour: 'orange' },
      { def: 'cockpit', at: [2, 9, 4], colour: 'teal' },
    ],
    wheels: { front: 'wheel_offroad', rear: 'wheel_offroad', colour: 'yellow' },
    drives: { front: true, rear: true },
  },
  soapbox: {
    pieces: [
      { def: 'chassis_slim', at: [2, 3, 0], colour: 'brown' },
      { def: 'axle_beam', at: [1, 0, 1], colour: 'grey' },
      { def: 'axle_beam', at: [1, 0, 10], colour: 'grey' },
      { def: 'curve_long', at: [2, 5, 0], colour: 'red' },
      { def: 'brick_2x3', at: [2, 5, 4], colour: 'red' },
      { def: 'ballast', at: [2, 5, 10], colour: 'dark_grey' },
      { def: 'driver', at: [2, 5, 7], colour: 'yellow' },
    ],
    wheels: { front: 'wheel_cart', rear: 'wheel_cart_big', colour: 'sand' },
    drives: { front: false, rear: true },
  },
  monster: {
    pieces: [
      { def: 'chassis_short', at: [1, 6, 0], colour: 'dark_grey' },
      { def: 'axle_beam_wide', at: [0, 3, 1], colour: 'grey' },
      { def: 'axle_beam_wide', at: [0, 3, 6], colour: 'grey' },
      { def: 'plate_4x8', at: [1, 8, 0], colour: 'lime' },
      { def: 'slope_wide', at: [1, 9, 0], colour: 'lime' },
      { def: 'brick_2x3', at: [1, 9, 2], colour: 'lime' },
      { def: 'brick_2x3', at: [3, 9, 2], colour: 'lime' },
      { def: 'windscreen', at: [1, 12, 2], colour: 'lime' },
      { def: 'light_bar', at: [1, 17, 3], colour: 'dark_grey' },
      { def: 'brick_1x3', at: [1, 9, 5], colour: 'lime' },
      { def: 'brick_1x3', at: [4, 9, 5], colour: 'lime' },
      { def: 'tile_2x2', at: [2, 9, 6], colour: 'dark_grey' },
    ],
    wheels: { front: 'wheel_monster', rear: 'wheel_monster', colour: 'chrome' },
    drives: { front: true, rear: true },
  },
  hotrod: {
    pieces: [
      { def: 'chassis_long', at: [1, 3, 0], colour: 'black' },
      { def: 'axle_beam', at: [1, 0, 1], colour: 'grey' },
      { def: 'axle_beam', at: [1, 0, 10], colour: 'grey' },
      { def: 'grille_brick', at: [2, 5, 0], colour: 'chrome', yaw: 1 },
      { def: 'engine_v8', at: [2, 5, 1], colour: 'dark_red' },
      { def: 'windscreen', at: [1, 5, 4], colour: 'dark_red' },
      { def: 'brick_2x6', at: [1, 5, 6], colour: 'dark_red' },
      { def: 'brick_2x6', at: [3, 5, 6], colour: 'dark_red' },
      { def: 'tile_4x4', at: [1, 8, 7], colour: 'dark_red' },
      { def: 'spoiler_lip', at: [1, 8, 11], colour: 'dark_red' },
    ],
    wheels: { front: 'wheel_road', rear: 'wheel_drag', colour: 'chrome' },
    drives: { front: false, rear: true },
  },
  formula: {
    pieces: [
      { def: 'chassis_slim', at: [2, 3, 0], colour: 'dark_grey' },
      { def: 'axle_beam_wide', at: [0, 0, 1], colour: 'dark_grey' },
      { def: 'axle_beam_wide', at: [0, 0, 10], colour: 'dark_grey' },
      { def: 'front_wing', at: [0, 5, 0], colour: 'white' },
      { def: 'curve_long', at: [2, 5, 2], colour: 'dark_green' },
      { def: 'plate_2x6', at: [0, 5, 6], colour: 'dark_green', yaw: 1 },
      { def: 'plate_2x6', at: [0, 5, 8], colour: 'dark_green', yaw: 1 },
      { def: 'curve_long', at: [0, 6, 6], colour: 'dark_green' },
      { def: 'curve_long', at: [4, 6, 6], colour: 'dark_green' },
      { def: 'driver', at: [2, 6, 6], colour: 'white' },
      { def: 'curve_short', at: [2, 6, 8], colour: 'dark_green', yaw: 2 },
      { def: 'brick_2x2', at: [2, 5, 10], colour: 'dark_grey' },
      { def: 'plate_2x4', at: [1, 8, 10], colour: 'dark_grey', yaw: 1 },
      { def: 'spoiler', at: [1, 9, 10], colour: 'white' },
    ],
    wheels: { front: 'wheel_slick', rear: 'wheel_slick', colour: 'gold' },
    drives: { front: false, rear: true },
  },
}

function build(id: StarterId, now: number, random: () => number): CarDocument {
  const info = STARTERS.find(starter => starter.id === id)!
  const recipe = RECIPES[id]
  const car = createEmptyCar({ name: info.name, now, random, starterId: id, forward: FORWARD })
  let counter = 0
  const next = () => `p${++counter}`
  const instances: PartInstance[] = recipe.pieces.map(piece => ({
    id: next(),
    defId: piece.def,
    defVersion: 1,
    pos: piece.at,
    yaw: piece.yaw ?? 0,
    colour: piece.colour,
    config: {},
  }))

  // Wheels go wherever a wheel fits on the axle beams: every socket gets one, the front axle's or the rear's.
  const ends = instances.filter(instance => getDefinition(instance.defId)!.axleSockets.length > 0).map(instance => instance.pos[2])
  const frontZ = Math.min(...ends)
  const wheelIds: Array<{ id: string, front: boolean }> = []
  for (const front of [true, false]) {
    const def = front ? recipe.wheels.front : recipe.wheels.rear
    for (const spot of findPlacements(getDefinition(def)!, instances, getDefinition).filter(candidate => (candidate.pos[2] === frontZ) === front)) {
      const wheelId = next()
      instances.push({ id: wheelId, defId: def, defVersion: 1, pos: spot.pos, yaw: spot.yaw, colour: recipe.wheels.colour, config: {} })
      wheelIds.push({ id: wheelId, front })
    }
  }

  const group = (front: boolean, drive: boolean) => ({
    id: front ? 'wheels_front' : 'wheels_rear',
    instanceIds: wheelIds.filter(wheel => wheel.front === front).map(wheel => wheel.id),
    drive,
    steer: front,
    brake: true,
    steerDirection: 1 as const,
    symmetryWith: null,
  })

  return withDerivedConnections({
    ...car,
    instances,
    rootInstanceId: instances[0]!.id,
    wheelGroups: [group(true, recipe.drives.front), group(false, recipe.drives.rear)],
  })
}

/**
 * A starter is ordinary car data made from the same parts as any user's car. `random` gives the new car its ids (see
 * `makeId`).
 */
export function createStarter(id: StarterId, now: number, random: () => number): CarDocument {
  return build(id, now, random)
}
