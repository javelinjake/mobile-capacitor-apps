import type { ChallengeDefinition } from '../challenge'
import { gridSpot, raceGates } from '../course'
import { onSlide } from '../places/slopes'
import { DERBY, DERBY_FINISH, LEAP, SKI, STREET_COURSE } from '../places/street'
import { gate, lane } from './shared'

const start = gridSpot(STREET_COURSE, 4, -1.1)
const halfWay = (DERBY.spec.top + DERBY.footZ) / 2
const onDerby = DERBY.spec.height - (halfWay - DERBY.spec.top) * Math.tan(DERBY.spec.angle)
const lip = (jump: typeof SKI) => ({ ...gate('lip', jump.spec.x, jump.lipY, jump.lipZ - 0.1, jump.spec.half + 0.3), halfHeight: 2 })

// minAirSeconds: a bump at the lip is not a landing. settleLimit: long enough to right itself.
const STUNT = { minAirSeconds: 0.12, settleSeconds: 0.9, settleLimit: 6, stopSpeed: 0.15, timeLimit: 40 }

export const STREET_CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'street_race',
    version: 1,
    environmentId: 'street',
    kind: 'race',
    name: 'Street Race',
    objective: 'Two fast laps round the car park against three rivals.',
    power: 'powered',
    start,
    spawnClearance: lane(start.ground[0], start.ground[2]),
    ...raceGates(STREET_COURSE, 2, 7),
    outOfBounds: [],
    fallBelow: -1,
    rule: 'race',
    race: {
      laps: 2,
      course: STREET_COURSE,
      rivals: [
        { starter: 'racer', start: gridSpot(STREET_COURSE, 2, 1.1), pace: 5.4, corner: 7, line: 0.6 },
        { starter: 'formula', start: gridSpot(STREET_COURSE, 2, -1.1), pace: 5.8, corner: 8, line: -0.5 },
        { starter: 'hotrod', start: gridSpot(STREET_COURSE, 4, 1.1), pace: 5.1, corner: 6, line: 0 },
      ],
    },
    params: { timeLimit: 240 },
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Race time' },
    greatRun: 60,
  },
  {
    id: 'street_derby',
    version: 1,
    environmentId: 'street',
    kind: 'race',
    name: 'Soapbox Derby',
    objective: 'No motors. Four cars, one hill. First over the line wins.',
    power: 'gravity',
    start: onSlide(DERBY, 0.8, 1),
    spawnClearance: lane(DERBY.spec.x + 1, DERBY.spec.top + 0.8, DERBY.spec.height),
    checkpoints: [
      gate('half-way', DERBY.spec.x, onDerby, halfWay, DERBY.spec.half, DERBY.spec.angle),
      gate('foot', DERBY.spec.x, 0, DERBY.footZ + 1, DERBY.spec.half + 1),
    ],
    finish: gate('finish', DERBY.spec.x, 0, DERBY_FINISH, DERBY.spec.half + 3),
    outOfBounds: [],
    fallBelow: -1,
    rule: 'race',
    race: {
      laps: 1,
      rivals: [
        { starter: 'soapbox', start: onSlide(DERBY, 0.8, 3), pace: 20, corner: 1, line: 3 },
        { starter: 'racer', start: onSlide(DERBY, 0.8, -1), pace: 20, corner: 1, line: -1 },
        { starter: 'monster', start: onSlide(DERBY, 0.8, -3), pace: 20, corner: 1, line: -3 },
      ],
    },
    params: { timeLimit: 60 },
    primary: { metric: 'time', better: 'lower', unit: 's', label: 'Race time' },
    greatRun: 5.4,
  },
  {
    id: 'street_ski',
    version: 1,
    environmentId: 'street',
    kind: 'jump',
    name: 'Ski Jump',
    objective: 'No motor. Roll down the big ramp and fly. Land far, on your wheels, in one piece.',
    power: 'gravity',
    start: onSlide(SKI),
    spawnClearance: lane(SKI.spec.x, SKI.spec.top + 0.8, SKI.spec.height),
    checkpoints: [lip(SKI)],
    finish: null,
    outOfBounds: [],
    fallBelow: -1,
    rule: 'stunt',
    params: STUNT,
    primary: { metric: 'jumpPoints', better: 'higher', unit: 'pts', label: 'Jump points' },
    greatRun: 45,
  },
  {
    id: 'street_leap',
    version: 1,
    environmentId: 'street',
    kind: 'jump',
    name: 'Gap Jump',
    objective: 'Full power down the ramp and over the gap. Land far, on your wheels, in one piece.',
    power: 'powered',
    start: onSlide(LEAP),
    spawnClearance: lane(LEAP.spec.x, LEAP.spec.top + 0.8, LEAP.spec.height),
    checkpoints: [lip(LEAP)],
    finish: null,
    outOfBounds: [],
    fallBelow: -1,
    rule: 'stunt',
    params: STUNT,
    primary: { metric: 'jumpPoints', better: 'higher', unit: 'pts', label: 'Jump points' },
    greatRun: 35,
  },
]
