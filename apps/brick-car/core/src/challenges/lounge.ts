import type { ChallengeDefinition } from '../challenge'
import { gridSpot, raceGates } from '../course'
import { LOUNGE_COURSE, LOUNGE_RAMP } from '../places/lounge'
import { gate, lane } from './shared'

const start = gridSpot(LOUNGE_COURSE, 3.9, -0.9)
const slope = Math.atan2(LOUNGE_RAMP.height, LOUNGE_RAMP.foot - LOUNGE_RAMP.top)

export const LOUNGE_CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'lounge_race',
    version: 1,
    environmentId: 'lounge',
    kind: 'race',
    name: 'Living Room Grand Prix',
    objective: 'Two laps round the living room against three rivals.',
    power: 'powered',
    start,
    spawnClearance: lane(start.ground[0], start.ground[2]),
    ...raceGates(LOUNGE_COURSE, 2),
    outOfBounds: [],
    fallBelow: -1,
    rule: 'race',
    race: {
      laps: 2,
      course: LOUNGE_COURSE,
      rivals: [
        { starter: 'hotrod', start: gridSpot(LOUNGE_COURSE, 2, 0.9), pace: 4.6, corner: 5, line: 0.5 },
        { starter: 'racer', start: gridSpot(LOUNGE_COURSE, 2, -0.9), pace: 5, corner: 6, line: -0.4 },
        { starter: 'buggy', start: gridSpot(LOUNGE_COURSE, 3.9, 0.9), pace: 4.2, corner: 4.5, line: 0 },
      ],
    },
    params: { timeLimit: 180 },
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Race time' },
    greatRun: 50,
  },
  {
    id: 'lounge_roll',
    version: 1,
    environmentId: 'lounge',
    kind: 'speed',
    name: 'Long Roll',
    objective: 'No motor. Let go at the top of the board and see how far your car rolls.',
    power: 'gravity',
    start: { ground: [LOUNGE_RAMP.x, LOUNGE_RAMP.height - 0.7 * Math.tan(slope), LOUNGE_RAMP.top + 0.7], yaw: 0, pitch: slope },
    spawnClearance: lane(LOUNGE_RAMP.x, LOUNGE_RAMP.top + 0.7, LOUNGE_RAMP.height),
    checkpoints: [gate('foot', LOUNGE_RAMP.x, 0, LOUNGE_RAMP.foot, 1.5)],
    finish: null,
    outOfBounds: [],
    fallBelow: -1,
    rule: 'roll',
    // stopSpeed for stopHold seconds is stopped. startLimit: given up on if it never gets off the board.
    params: { stopSpeed: 0.08, stopHold: 0.6, startLimit: 15, timeLimit: 60 },
    primary: { metric: 'rollDistance', better: 'higher', unit: 'm', label: 'Distance rolled' },
    greatRun: 40,
  },
]
