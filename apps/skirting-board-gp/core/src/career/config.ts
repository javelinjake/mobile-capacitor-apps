import type { LayoutId, RoomId } from '../balance'
import type { RaceId, SetupId } from '../state'
import type { Patch, Surface } from '../track'

/**
 * Every number a race runs on. A race is worked out from the real circuit (its straights, bends, climbs and surfaces)
 * and what the player chose, with nothing left to chance: the same plan always gives the same time.
 */
export const SETUP_IDS: readonly SetupId[] = ['speed', 'control', 'range']

/** Percentages of ordinary speed, 100 when left out. */
export interface Effect {
  straight?: number
  bend?: number
  climb?: number
  descent?: number
  surfaces?: Partial<Record<Surface, number>>
  /** Speed among other cars: see `Race.traffic`. */
  traffic?: number
  /** How far one battery goes. */
  range?: number
  /** How long a battery change takes. */
  swap?: number
  /** Added once, on the last lap: getting past the car in front. */
  passMs?: number
  /** Laps, counted from 1, that run at another speed: tyres warming up or wearing out. */
  stages?: { from: number, to?: number, all?: number, surfaces?: Partial<Record<Surface, number>> }[]
  /** Takes the circuit's other way round. */
  other?: true
}

export interface Option {
  id: string
  effect: Effect
}

export interface Race {
  id: RaceId
  room: RoomId
  layout: LayoutId
  laps: number
  /** What is on the road. Left out, whatever is there day to day. */
  patches?: readonly Patch[]
  /** Laps run among other cars at the start. */
  traffic?: number
  /** The team level it is pitched at. */
  level: number
}

export interface CareerConfig {
  /** Pieces each lap is worked out in. */
  slices: number
  /** Metres a second on a flat straight at the race's own level. */
  speed: number
  /** Bends: `least` percent at the tightest, `perMetre` more for each metre of radius, up to 100. */
  bend: { least: number, perMetre: number, straightFrom: number, coneRadius: number }
  /** Percent of speed lost for each unit of slope going up, and gained coming down. */
  slope: { up: number, down: number, flat: number }
  /** Ordinary speed on each surface, percent. */
  surfaces: Record<Surface, number>
  traffic: number
  battery: { metres: number, swapMs: number }
  /** Percent of speed for each team level above or below the race's, between the limits. */
  team: { perLevel: number, least: number, most: number }
  /** Tapping: each tap up to `taps` is worth its share of `percent` of the race. */
  push: { taps: number, percent: number }
  /** The other three cars: how long each takes, percent of the best plan at the race's level, quickest first. */
  rivals: readonly number[]
  setups: Record<SetupId, Effect>
  /** Each room's own decision. The first room has none. */
  options: Record<RoomId, readonly Option[]>
  races: readonly Race[]
}

const patch = (surface: Surface, from: number, to: number): Patch => ({ surface, from, to })

/** A room's three races: laps for each, and whatever is particular to one of them. */
function races(room: RoomId, level: number, rows: readonly [Partial<Race>, Partial<Race>, Partial<Race>]): Race[] {
  return rows.map((row, index) => ({
    id: `${room}-${index + 1 as 1 | 2 | 3}`,
    room,
    layout: room === 'bedroom' ? 'hallway' : room,
    laps: 5,
    // The second and third ask a little more of the team than the one that opens the next room.
    level: level + index * 4,
    ...row,
  }))
}

export const DEFAULT_CAREER: CareerConfig = {
  slices: 72,
  speed: 2.5,
  bend: { least: 42, perMetre: 76, straightFrom: 1.2, coneRadius: 0.42 },
  slope: { up: 90, down: 40, flat: 0.02 },
  surfaces: { wet: 82, rug: 84, oil: 80, gravel: 80, dust: 88, sun: 100, cones: 100 },
  traffic: 90,
  battery: { metres: 64, swapMs: 1500 },
  team: { perLevel: 0.6, least: 70, most: 112 },
  push: { taps: 40, percent: 4 },
  rivals: [100.4, 103.5, 108],
  setups: {
    speed: { straight: 108, bend: 95 },
    control: { straight: 96, bend: 104.5 },
    range: { straight: 99, bend: 99, range: 170 },
  },
  options: {
    bedroom: [],
    landing: [
      { id: 'low-gear', effect: { climb: 120, straight: 97 } },
      { id: 'high-gear', effect: { straight: 103, descent: 106, climb: 90 } },
    ],
    study: [
      { id: 'long-way', effect: {} },
      { id: 'short-way', effect: { other: true, bend: 91, straight: 97 } },
    ],
    kitchen: [
      { id: 'slicks', effect: { straight: 102, bend: 102, surfaces: { wet: 84 } } },
      { id: 'wets', effect: { straight: 98, bend: 98, surfaces: { wet: 118 } } },
    ],
    lounge: [
      { id: 'low', effect: { straight: 101, bend: 103, surfaces: { rug: 90 } } },
      { id: 'raised', effect: { bend: 98, surfaces: { rug: 114 } } },
    ],
    hall: [
      { id: 'lead', effect: {} },
      { id: 'tow', effect: { straight: 107, passMs: 1100 } },
    ],
    garage: [
      { id: 'soft', effect: { stages: [{ from: 1, to: 4, all: 102 }, { from: 5, all: 95 }] } },
      { id: 'hard', effect: { surfaces: { oil: 104 }, stages: [{ from: 1, to: 2, all: 94 }, { from: 3, all: 101 }] } },
    ],
    garden: [
      { id: 'small-battery', effect: { straight: 103, bend: 103, range: 70 } },
      { id: 'big-battery', effect: { straight: 99, bend: 99, range: 190 } },
    ],
    loft: [
      { id: 'no-shell', effect: { bend: 104, range: 170, surfaces: { dust: 106 } } },
      { id: 'no-tyres', effect: { straight: 114, range: 170, surfaces: { dust: 96 } } },
      { id: 'no-battery', effect: { straight: 106, bend: 103, surfaces: { dust: 104 } } },
    ],
    conservatory: [
      { id: 'flat-out', effect: { straight: 102, bend: 102, stages: [{ from: 3, surfaces: { sun: 86 } }] } },
      { id: 'fan', effect: { straight: 99, bend: 99 } },
    ],
    club: [
      { id: 'bold', effect: { traffic: 107, straight: 101, stages: [{ from: 5, all: 96 }] } },
      { id: 'careful', effect: { traffic: 97, bend: 102, swap: 60 } },
    ],
    cup: [
      { id: 'dry', effect: { straight: 103, bend: 103, surfaces: { wet: 88, rug: 88, dust: 92 } } },
      { id: 'all-round', effect: { surfaces: { wet: 112, rug: 110, dust: 106 } } },
      { id: 'long-run', effect: { range: 190, surfaces: { wet: 107, rug: 106, dust: 104 } } },
    ],
  },
  races: [
    ...races('bedroom', 78, [
      { laps: 2 },
      { laps: 2, patches: [patch('cones', 0.02, 0.16), patch('cones', 0.5, 0.72)] },
      { laps: 5 },
    ]),
    ...races('landing', 94, [
      { laps: 4 },
      { laps: 4, patches: [patch('cones', 0.24, 0.42), patch('cones', 0.8, 0.96)] },
      { laps: 9 },
    ]),
    ...races('study', 107, [
      { laps: 4 },
      { laps: 5, patches: [patch('cones', 0.1, 0.32)] },
      { laps: 11 },
    ]),
    ...races('kitchen', 120, [
      { laps: 4, patches: [] },
      { laps: 5 },
      { laps: 9, patches: [patch('wet', 0.4, 0.5)] },
    ]),
    ...races('lounge', 133, [
      { laps: 5, patches: [patch('rug', 0.03, 0.12)] },
      { laps: 5, patches: [patch('rug', 0.03, 0.31), patch('rug', 0.74, 0.92)] },
      { laps: 10 },
    ]),
    ...races('hall', 146, [
      { laps: 3 },
      { laps: 5, patches: [patch('cones', 0.46, 0.84)] },
      { laps: 9 },
    ]),
    ...races('garage', 158, [
      { laps: 4 },
      { laps: 5, patches: [patch('oil', 0.32, 0.49), patch('oil', 0.86, 0.96)] },
      { laps: 11 },
    ]),
    ...races('garden', 171, [
      { laps: 4, patches: [] },
      { laps: 5 },
      { laps: 13 },
    ]),
    ...races('loft', 184, [
      { laps: 5, patches: [] },
      { laps: 6, patches: [patch('dust', 0.2, 0.75)] },
      { laps: 13, patches: [patch('dust', 0.3, 0.5)] },
    ]),
    ...races('conservatory', 196, [
      { laps: 2 },
      { laps: 4, patches: [patch('cones', 0.02, 0.18), patch('sun', 0.33, 0.55)] },
      { laps: 9 },
    ]),
    ...races('club', 206, [
      { laps: 3 },
      { laps: 5, traffic: 4 },
      { laps: 12, traffic: 2 },
    ]),
    ...races('cup', 216, [
      { laps: 3, patches: [] },
      { laps: 4 },
      { laps: 8 },
    ]),
  ],
}

export function raceById(career: CareerConfig, id: RaceId): Race {
  const race = career.races.find(each => each.id === id)
  if (!race)
    throw new Error(`No race ${id}`)
  return race
}

export function racesIn(career: CareerConfig, room: RoomId): Race[] {
  return career.races.filter(race => race.room === room)
}
