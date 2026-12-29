import type { ChallengeDefinition } from '../challenge'
import type { CompiledVehicle } from '../compile'
import type { PlaceId } from '../environment'
import { GARAGE_CHALLENGES } from './garage'
import { GARDEN_CHALLENGES } from './garden'
import { KITCHEN_CHALLENGES } from './kitchen'
import { LOUNGE_CHALLENGES } from './lounge'
import { freeDrive } from './shared'
import { STREET_CHALLENGES } from './street'

/**
 * Every challenge and the free drive in each place. The numbers in `params` and `greatRun` are provisional: they were
 * set by running scripted input (see the app's tests/unit/harness) and then rounding, and are meant to be re-tuned by
 * playing. Each carries a version, so a retune never mixes old and new results.
 */
export const CHALLENGES: readonly ChallengeDefinition[] = [
  ...LOUNGE_CHALLENGES,
  ...STREET_CHALLENGES,
  ...GARAGE_CHALLENGES,
  ...KITCHEN_CHALLENGES,
  ...GARDEN_CHALLENGES,
  freeDrive('kitchen', 'Kitchen free drive', [-6, 0, -6]),
  freeDrive('lounge', 'Living room free drive', [13, 0, -6]),
  freeDrive('garage', 'Garage free drive', [7, 0, -12]),
  freeDrive('garden', 'Garden free drive', [0, 0, -24]),
  freeDrive('street', 'Street free drive', [4, 0, -12]),
]

export const getChallenge = (id: string) => CHALLENGES.find(challenge => challenge.id === id)

/** The scored challenges, in the order they are shown. */
export const SCORED = CHALLENGES.filter(challenge => challenge.rule !== 'free')

export const challengesIn = (environmentId: PlaceId) => SCORED.filter(challenge => challenge.environmentId === environmentId)

/** The ones a car needs its motor for, or the ones it does without. */
export const challengesBy = (power: ChallengeDefinition['power']) => SCORED.filter(challenge => challenge.power === power)

export const freeDriveFor = (environmentId: PlaceId) => CHALLENGES.find(challenge => challenge.rule === 'free' && challenge.environmentId === environmentId)!

/** Does the car fit where it would start? A car too big for its lane is offered free drive instead. */
export function fitsSpawn(vehicle: Pick<CompiledVehicle, 'dimensions'>, challenge: Pick<ChallengeDefinition, 'spawnClearance'>) {
  const { half } = challenge.spawnClearance
  return vehicle.dimensions.width <= half[0] * 2 + 1e-9 && vehicle.dimensions.length <= half[2] * 2 + 1e-9 && vehicle.dimensions.height <= half[1] * 2 + 1e-9
}
