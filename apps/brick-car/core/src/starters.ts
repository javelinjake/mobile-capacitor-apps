import type { CarDocument, PartInstance, Yaw } from './types'
import { getDefinition } from './catalogue'
import { createEmptyCar, withDerivedConnections } from './documents'
import { findPlacements } from './placement'

export type StarterId = 'racer' | 'buggy'

export interface StarterInfo {
  id: StarterId
  name: string
  tagline: string
}

export const STARTERS: readonly StarterInfo[] = [
  { id: 'racer', name: 'Racer', tagline: 'Low and quick' },
  { id: 'buggy', name: 'Buggy', tagline: 'Ready for mud' },
]

interface Piece {
  def: string
  at: [number, number, number]
  colour: string
  yaw?: Yaw
}

function build(id: StarterId, name: string, wheelDef: string, wheelColour: string, pieces: Piece[], rearDrives: boolean, frontDrives: boolean, now: number, random: () => number): CarDocument {
  const car = createEmptyCar({ name, now, random, starterId: id, forward: [0, 1] })
  let counter = 0
  const next = () => `p${++counter}`
  const instances: PartInstance[] = pieces.map(piece => ({
    id: next(),
    defId: piece.def,
    defVersion: 1,
    pos: piece.at,
    yaw: piece.yaw ?? 0,
    colour: piece.colour,
    config: {},
  }))

  // Wheels go wherever a wheel fits on the axle beams: every socket gets one.
  const wheelDefinition = getDefinition(wheelDef)!
  const spots = findPlacements(wheelDefinition, instances, getDefinition)
  const wheelIds: Array<{ id: string, z: number }> = []
  for (const spot of spots) {
    const id = next()
    instances.push({ id, defId: wheelDef, defVersion: 1, pos: spot.pos, yaw: spot.yaw, colour: wheelColour, config: {} })
    wheelIds.push({ id, z: spot.pos[2] })
  }

  const zs = [...new Set(wheelIds.map(wheel => wheel.z))].sort((a, b) => b - a)
  const [frontZ, rearZ] = [zs[0]!, zs[zs.length - 1]!]
  const group = (z: number, label: string, steer: boolean, drive: boolean) => ({
    id: `wheels_${label}`,
    instanceIds: wheelIds.filter(wheel => wheel.z === z).map(wheel => wheel.id),
    drive,
    steer,
    brake: true,
    steerDirection: 1 as const,
    symmetryWith: null,
  })

  return withDerivedConnections({
    ...car,
    instances,
    rootInstanceId: instances[0]!.id,
    wheelGroups: [group(frontZ, 'front', true, frontDrives), group(rearZ, 'rear', false, rearDrives)],
  })
}

const racerPieces: Piece[] = [
  { def: 'chassis_short', at: [1, 3, 0], colour: 'blue' },
  { def: 'axle_beam', at: [1, 0, 1], colour: 'grey' },
  { def: 'axle_beam', at: [1, 0, 6], colour: 'grey' },
  { def: 'slope_short', at: [1, 5, 0], colour: 'blue' },
  { def: 'slope_short', at: [3, 5, 0], colour: 'blue' },
  { def: 'brick_2x4', at: [1, 5, 2], colour: 'white' },
  { def: 'brick_2x4', at: [3, 5, 2], colour: 'white' },
  { def: 'cockpit', at: [2, 8, 3], colour: 'blue' },
  { def: 'spoiler', at: [1, 5, 6], colour: 'blue' },
]

const buggyPieces: Piece[] = [
  { def: 'chassis_short', at: [1, 3, 0], colour: 'teal' },
  { def: 'axle_beam', at: [1, 0, 1], colour: 'grey' },
  { def: 'axle_beam', at: [1, 0, 6], colour: 'grey' },
  { def: 'bumper', at: [1, 5, 0], colour: 'teal' },
  { def: 'plate_4x6', at: [1, 5, 1], colour: 'orange' },
  { def: 'slope_short', at: [1, 6, 1], colour: 'orange' },
  { def: 'slope_short', at: [3, 6, 1], colour: 'orange' },
  { def: 'brick_2x4', at: [1, 6, 3], colour: 'orange' },
  { def: 'brick_2x4', at: [3, 6, 3], colour: 'orange' },
  { def: 'cockpit', at: [2, 9, 4], colour: 'teal' },
]

/**
 * A starter is ordinary car data made from the same parts as any user's car. Racer drives the rear wheels, Buggy all
 * four. `random` gives the new car its ids (see `makeId`).
 */
export function createStarter(id: StarterId, now: number, random: () => number): CarDocument {
  return id === 'racer'
    ? build('racer', 'Racer', 'wheel_road', 'black', racerPieces, true, false, now, random)
    : build('buggy', 'Buggy', 'wheel_offroad', 'black', buggyPieces, true, true, now, random)
}
