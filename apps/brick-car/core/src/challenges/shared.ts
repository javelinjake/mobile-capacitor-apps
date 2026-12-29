import type { ChallengeDefinition, Gate, VolumeBox } from '../challenge'
import type { PlaceId } from '../environment'
import type { Vec3 } from '../units'

export const DEG = Math.PI / 180

/** A line across the route, crossed along +z. */
export function gate(id: string, x: number, y: number, z: number, halfWidth: number, pitch = 0): Gate {
  return { id, centre: [x, y, z], direction: [0, 1], halfWidth, halfHeight: 1.2, pitch }
}

/** Room for a car at the start of a lane. */
export const lane = (x: number, z: number, y = 0): VolumeBox => ({ centre: [x, y + 0.5, z], half: [0.8, 0.9, 1.1] })

/** A place to drive about in with nothing to win. */
export function freeDrive(environmentId: PlaceId, name: string, ground: Vec3, yaw = 0): ChallengeDefinition {
  return {
    id: `free_${environmentId}`,
    version: 2,
    environmentId,
    kind: 'free',
    name,
    objective: 'Drive anywhere. Nothing to finish.',
    power: 'powered',
    start: { ground, yaw, pitch: 0 },
    spawnClearance: { centre: [ground[0], ground[1] + 1, ground[2]], half: [4, 2, 4] },
    checkpoints: [],
    finish: null,
    outOfBounds: [],
    fallBelow: -3,
    rule: 'free',
    params: {},
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Time' },
    greatRun: 0,
  }
}
