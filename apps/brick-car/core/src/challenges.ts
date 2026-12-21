import type { ChallengeDefinition, Gate, VolumeBox } from './challenge'
import type { CompiledVehicle } from './compile'
import { GARDEN, KITCHEN, KITCHEN_RAMP } from './environment'

const kitchenRamp = (z: number) => KITCHEN_RAMP.drop * (1 - z / KITCHEN_RAMP.run)
const bank = (z: number) => 1.8 * (z + 4) / 10

function gate(id: string, x: number, y: number, z: number, halfWidth: number, pitch = 0): Gate {
  return { id, centre: [x, y, z], direction: [0, 1], halfWidth, halfHeight: 1.2, pitch }
}

const lane = (x: number, z: number): VolumeBox => ({ centre: [x, 0.5, z], half: [0.8, 0.9, 1.1] })
const DEG = Math.PI / 180

const open = (z: number): VolumeBox => ({ centre: [0, 1, z], half: [4, 2, 4] })

/**
 * The eight V1 challenges and the two free-drive areas. The numbers in `params` and `greatRun` are provisional: they
 * were set by running scripted input against the two starter cars (see tests/unit/calibration) and then rounding, and
 * are meant to be re-tuned by playing. Each carries a version, so a retune never mixes old and new results.
 */
export const CHALLENGES: readonly ChallengeDefinition[] = [
  {
    id: 'kitchen_sprint',
    version: 1,
    environmentId: 'kitchen',
    name: 'Kitchen Ramp Run',
    objective: 'Roll down the ramp to the finish.',
    power: 'gravity',
    start: { ground: [0, kitchenRamp(0.7), 0.7], yaw: 0, pitch: KITCHEN_RAMP.angle },
    spawnClearance: { centre: [0, kitchenRamp(0.7) + 0.5, 0.7], half: [0.6, 0.6, 0.8] },
    checkpoints: [gate('ramp-mid', 0, kitchenRamp(5), 5, 1.3, KITCHEN_RAMP.angle), gate('ramp-foot', 0, 0, 10.5, 1.5), gate('floor-mid', 0, 0, 11.8, 2.5)],
    finish: gate('finish', 0, 0, 13.4, 3),
    outOfBounds: [],
    fallBelow: -1,
    rule: 'sprint',
    params: {},
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Time' },
    greatRun: 3.6,
  },
  {
    id: 'kitchen_acceleration',
    version: 1,
    environmentId: 'kitchen',
    name: 'Kitchen Quick Start',
    objective: 'Floor it. How fast can you reach top speed?',
    power: 'powered',
    start: { ground: [-6, 0, -10], yaw: 0, pitch: 0 },
    spawnClearance: lane(-6, -10),
    checkpoints: [],
    finish: null,
    outOfBounds: [],
    fallBelow: -1,
    rule: 'acceleration',
    params: { targetSpeed: 3, holdSeconds: 0.25, timeLimit: 20 },
    primary: { metric: 'accelerationTime', better: 'lower', unit: 's', label: 'Time to speed' },
    greatRun: 1,
  },
  {
    id: 'kitchen_braking',
    version: 1,
    environmentId: 'kitchen',
    name: 'Kitchen Stop Box',
    objective: 'Cross the white line at the target speed, then stop as short as you can.',
    power: 'powered',
    start: { ground: [6, 0, -10], yaw: 0, pitch: 0 },
    spawnClearance: lane(6, -10),
    checkpoints: [gate('test-start', 6, 0, 4, 1.2)],
    finish: null,
    outOfBounds: [],
    fallBelow: -1,
    rule: 'braking',
    // reverseSpeed: backwards faster than this (m/s) while stopping makes it practice.
    params: { targetEntrySpeed: 4, entryTolerance: 0.1, zoneEndZ: 16, laneCentreX: 6, laneHalfWidth: 0.7, stopSpeed: 0.12, stopHold: 0.5, brakeThreshold: 0.3, reverseSpeed: 0.2, timeLimit: 40 },
    primary: { metric: 'stoppingDistance', better: 'lower', unit: 'm', label: 'Stopping distance' },
    greatRun: 1.2,
  },
  {
    id: 'kitchen_drift',
    version: 1,
    environmentId: 'kitchen',
    name: 'Kitchen Slide Corner',
    objective: 'Slide round the corner and keep it going.',
    power: 'powered',
    start: { ground: [-10, 0, -10], yaw: 0, pitch: 0 },
    spawnClearance: lane(-10, -10),
    checkpoints: [],
    finish: null,
    outOfBounds: [],
    fallBelow: -1,
    rule: 'drift',
    // zoneOverrun: how far past the end angle (radians) a slide still counts. backslide: how far back round the corner
    // (radians) a tick may go and still be advancing. finishShort: the corner is done this close to its end angle.
    params: { centreX: -4, centreZ: 12, flip: -1, startAngle: -0.6, radiusMin: 3.8, radiusMax: 8.2, endAngle: Math.PI / 2, zoneOverrun: 0.05, backslide: 0.001, finishShort: 0.02, minSpeed: 1, slipMin: 10 * DEG, slipMax: 60 * DEG, minSliding: 0.4, pointsPerSecond: 100, timeLimit: 40 },
    primary: { metric: 'driftScore', better: 'higher', unit: 'pts', label: 'Slide score' },
    greatRun: 60,
  },
  {
    id: 'kitchen_coast',
    version: 1,
    environmentId: 'kitchen',
    name: 'Kitchen Coast Test',
    objective: 'Hit the yellow line at the target speed. The motor cuts out. How fast are you going at the end?',
    power: 'powered',
    start: { ground: [12, 0, -12], yaw: 0, pitch: 0 },
    spawnClearance: lane(12, -12),
    checkpoints: [gate('motor-cut', 12, 0, -2, 1.2)],
    finish: gate('measure-end', 12, 0, 6, 1.5),
    outOfBounds: [],
    fallBelow: -1,
    rule: 'coast',
    // brakeThreshold: brake held above this (0 to 1) after the motor cuts makes it practice.
    params: { targetEntrySpeed: 4, entryTolerance: 0.1, brakeThreshold: 0.1 },
    primary: { metric: 'exitSpeed', better: 'higher', unit: 'm/s', label: 'Exit speed' },
    greatRun: 2.3,
  },
  {
    id: 'garden_mud',
    version: 1,
    environmentId: 'garden',
    name: 'Garden Mud Run',
    objective: 'Cross the mud and reach the finish.',
    power: 'powered',
    start: { ground: [-9, 0, -14], yaw: 0, pitch: 0 },
    spawnClearance: lane(-9, -14),
    checkpoints: [gate('mud-in', -9, 0, -2, 2.4), gate('mud-out', -9, 0, 10.4, 2.6)],
    finish: gate('finish', -9, 0, 20, 3),
    outOfBounds: [],
    fallBelow: -1,
    rule: 'mud',
    params: { progressFrom: -14, progressTo: 20 },
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Time' },
    greatRun: 8.5,
  },
  {
    id: 'garden_climb',
    version: 1,
    environmentId: 'garden',
    name: 'Garden Hill Climb',
    objective: 'Climb the bank to the top.',
    power: 'powered',
    start: { ground: [9, 0, -12], yaw: 0, pitch: 0 },
    spawnClearance: lane(9, -12),
    checkpoints: [gate('bank-low', 9, bank(-2), -2, 1.5, Math.atan2(1.8, 10)), gate('bank-mid', 9, bank(3), 3, 1.5, Math.atan2(1.8, 10))],
    finish: gate('top', 9, 1.8, 11, 1.5),
    outOfBounds: [],
    fallBelow: -1,
    rule: 'climb',
    params: { progressFrom: -12, progressTo: 11 },
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Time' },
    greatRun: 6.5,
  },
  {
    id: 'garden_jump',
    version: 1,
    environmentId: 'garden',
    name: 'Garden Plank Jump',
    objective: 'Launch off the plank and land on your wheels.',
    power: 'powered',
    start: { ground: [0, 0, -20], yaw: 0, pitch: 0 },
    spawnClearance: lane(0, -20),
    checkpoints: [gate('launch', 0, 0.3, -1, 1.4)],
    finish: null,
    outOfBounds: [],
    fallBelow: -1,
    rule: 'jump',
    // takeoffTicks and landingTicks: ticks in a row off (then on) the ground that count as a take-off (then a landing).
    params: { settleSeconds: 1, minAirSeconds: 0.05, takeoffTicks: 3, landingTicks: 3, timeLimit: 40 },
    primary: { metric: 'jumpDistance', better: 'higher', unit: 'm', label: 'Jump distance' },
    greatRun: 1.2,
  },
  {
    id: 'free_kitchen',
    version: 1,
    environmentId: 'kitchen',
    name: 'Kitchen free drive',
    objective: 'Drive anywhere. Nothing to finish.',
    power: 'powered',
    start: { ground: [-6, 0, -6], yaw: 0, pitch: 0 },
    spawnClearance: open(-6),
    checkpoints: [],
    finish: null,
    outOfBounds: [],
    fallBelow: -3,
    rule: 'free',
    params: {},
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Time' },
    greatRun: 0,
  },
  {
    id: 'free_garden',
    version: 1,
    environmentId: 'garden',
    name: 'Garden free drive',
    objective: 'Drive anywhere. Nothing to finish.',
    power: 'powered',
    start: { ground: [0, 0, -24], yaw: 0, pitch: 0 },
    spawnClearance: open(-24),
    checkpoints: [],
    finish: null,
    outOfBounds: [],
    fallBelow: -3,
    rule: 'free',
    params: {},
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Time' },
    greatRun: 0,
  },
]

export const getChallenge = (id: string) => CHALLENGES.find(challenge => challenge.id === id)

/** The eight scored challenges, in the order they are shown. */
export const SCORED = CHALLENGES.filter(challenge => challenge.rule !== 'free')

export const challengesIn = (environmentId: 'kitchen' | 'garden') => SCORED.filter(challenge => challenge.environmentId === environmentId)

export const freeDriveFor = (environmentId: 'kitchen' | 'garden') => CHALLENGES.find(challenge => challenge.rule === 'free' && challenge.environmentId === environmentId)!

export const ENVIRONMENT_DEFINITIONS = { kitchen: KITCHEN, garden: GARDEN }

/** Does the car fit where it would start? A car too big for its lane is offered free drive instead. */
export function fitsSpawn(vehicle: Pick<CompiledVehicle, 'dimensions'>, challenge: Pick<ChallengeDefinition, 'spawnClearance'>) {
  const { half } = challenge.spawnClearance
  return vehicle.dimensions.width <= half[0] * 2 + 1e-9 && vehicle.dimensions.length <= half[2] * 2 + 1e-9 && vehicle.dimensions.height <= half[1] * 2 + 1e-9
}
