import type { Rng } from '@ld/utils/random/rng'
import type { KIT } from './config'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { CREW, FIELDS, GH, GW, MH, MW, START_MONEY, TRACTOR } from './config'

export type KitType = keyof typeof KIT
export type StallType = Exclude<KitType, 'boards'>
export type JobType = 'loos' | 'straw' | 'power' | 'barrel' | 'sheep' | 'gazebo' | 'move'
export type FieldIndex = 0 | 1 | 2
export type DayIndex = 0 | 1 | 2
/** What spoils a day, for the two things people moaned about most. */
export type Moan = 'dry' | 'full' | 'food' | 'mud' | 'queue'
/** Where a day has got to: booking, setting up, the gates open, and the evening after. */
export type Phase = 'book' | 'build' | 'live' | 'night'
/** Something a trouble left on the field for the rest of the day. The first three change the rules; all of them are drawn. */
export type Mark = 'sulk' | 'rival' | 'badger' | 'zoo' | 'dog' | 'cow' | 'wedding' | 'hats' | 'gazebo'

/** Where a person is going: a stall's id, or one of these. */
export const NOWHERE = -2
export const HOME = -1
export const STAGE = 0

export interface Person {
  /** Their place in `people`. */
  id: number
  x: number
  y: number
  /** Seconds after the gates open that they come in. */
  late: number
  /** 0 is fine, 1 is unbearable. */
  dry: number
  full: number
  food: number
  /** 0 to 1. */
  mood: number
  to: number
  spotX: number
  spotY: number
  think: number
  queued: boolean
  wait: number
  work: number
  /** At the front and being served. */
  there: boolean
  in: boolean
  gone: boolean
  moving: boolean
  /** Which way they last went. */
  dx: number
  dy: number
  /** How much of them is brown, from the wellies up. */
  muck: number
  /** Mud on their boots, to be wiped on something. */
  boots: number
  /** Seconds left of not minding mud at all. */
  glad: number
  /** Seconds left stuck fast, or of a belly flop, or of a ride. 0 when not. */
  stuck: number
  /** Seconds before the mud can have them again. */
  wary: number
  flop: number
  ride: number
  /** Seconds until they would want another go on the slide. */
  sated: number
}

export interface Stall {
  id: number
  type: StallType
  gx: number
  gy: number
  /** People in the line, by id, the front first. */
  line: number[]
  uses: number
  shut: boolean
  /** Bought today and not yet opened: it can go back for all of its money. */
  fresh: boolean
  /** The slide's mud, 0 to 1. */
  fill: number
}

export interface Job {
  id: number
  type: JobType
  /** The stall it is for, or 0. */
  stall: number
  x: number
  y: number
  done: number
  takes: number
  sent: boolean
  since: number
}

export interface Crew {
  x: number
  y: number
  /** The job they are on, or 0. */
  job: number
  /** Points still to walk through, x then y. */
  path: number[]
}

export interface Tractor {
  x: number
  y: number
  /** Which way it points, in radians: 0 is across the field to the right, a quarter turn is down towards the gate. */
  angle: number
  /** Points still to visit, x then y. */
  path: number[]
  /** How many of those numbers are only the drive to the start of the line, with the blade up. */
  lead: number
  load: number
  ploughing: boolean
}

/** Something that just happened, for the screen to draw and the speaker to play. Never saved, never read by the rules. */
export type FieldEvent
  = | { kind: 'served', stall: number, x: number, y: number, earned: number }
    | { kind: 'full', stall: number, x: number, y: number }
    | { kind: 'done', job: JobType, x: number, y: number }
    | { kind: 'sign', job: JobType, x: number, y: number }
    | { kind: 'stuck', person: number, x: number, y: number }
    | { kind: 'pop', person: number, x: number, y: number, run: number, wellie: boolean }
    | { kind: 'flop', person: number, x: number, y: number }
    | { kind: 'ride', stall: number, x: number, y: number, metres: number }
    | { kind: 'splosh', stall: number, x: number, y: number, amount: number }
    | { kind: 'tip', x: number, y: number, amount: number, gone: boolean }
    | { kind: 'splat', x: number, y: number, amount: number }
    | { kind: 'band', on: boolean, slot: number }
    | { kind: 'rain', on: boolean }

/** The day's silly numbers. */
export interface Tally {
  stuck: number
  pulled: number
  bestRun: number
  wellies: number
  flops: number
  rides: number
  longest: number
  /** Mud moved by the tractor, in squares. */
  shifted: number
}

export interface DayResult {
  mood: number
  stars: number
  took: number
  moans: Record<Moan, number>
  line: number[]
  bands: number[]
  tally: Tally
  /** The brownest person on the field, and how brown. */
  muddiest: { person: number, muck: number }
}

/**
 * One weekend. Plain data, so it can be saved as it stands. `step` changes it in place: it holds two hundred people and
 * five thousand cells of mud thirty times a second, and copying them each time would cost a phone more than the rules do.
 */
export interface Weekend {
  field: FieldIndex
  seed: number
  day: DayIndex
  /** Steps taken since the weekend began. With the seed, it decides every roll. */
  tick: number
  /** Seconds since the gates opened. */
  t: number
  phase: Phase
  money: number
  spent: number
  took: number
  wet: number
  mud: Float32Array
  boards: Uint8Array
  /** How filthy each board is. */
  muck: Float32Array
  solid: Uint8Array
  stalls: Stall[]
  people: Person[]
  crews: Crew[]
  jobs: Job[]
  tractor: Tractor
  nextId: number
  mood: number
  moods: number[]
  moans: Record<Moan, number>
  left: number
  /** The music is off until this time. */
  silentUntil: number
  /** The two bands offered for each slot today, the ones booked, and every one had this weekend, by index into BANDS. */
  offers: [number, number][]
  bill: number[]
  hadBands: number[]
  /** Troubles still to come today, and every one had this weekend, by index into TROUBLES. */
  due: { trouble: number, t: number }[]
  hadTroubles: number[]
  /** The trouble waiting for an answer, or -1. Nothing moves until it has one. */
  asking: number
  marks: Mark[]
  /** Squares a badger has had roped off, until tonight. */
  holes: number[]
  /** Wellies left standing in the mud: x then y of each. */
  wellies: number[]
  tally: Tally
  lastPull: number
  run: number
  lastFlop: number
  results: DayResult[]
}

export const at = (gx: number, gy: number) => gy * GW + gx
export const inside = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < GW && gy < GH
export const squareOf = (x: number, y: number) => at(Math.min(GW - 1, Math.max(0, Math.floor(x))), Math.min(GH - 1, Math.max(0, Math.floor(y))))

export const newTally = (): Tally => ({ stuck: 0, pulled: 0, bestRun: 0, wellies: 0, flops: 0, rides: 0, longest: 0, shifted: 0 })
export const newMoans = (): Record<Moan, number> => ({ dry: 0, full: 0, food: 0, mud: 0, queue: 0 })

/** The rolls for one moment of a weekend. The same weekend at the same moment always rolls the same. */
export function rollsFor(w: Weekend, label: string): Rng {
  return createRng(hashSeed(w.seed, label, w.day, w.tick))
}

/** An empty field on Friday morning, with nothing on it but the stage. */
export function newWeekend({ seed, field = 0, money = START_MONEY }: { seed: number, field?: FieldIndex, money?: number }): Weekend {
  const w: Weekend = {
    field,
    seed,
    day: 0,
    tick: 0,
    t: 0,
    phase: 'book',
    money,
    spent: 0,
    took: 0,
    wet: FIELDS[field].wet,
    mud: new Float32Array(MW * MH),
    boards: new Uint8Array(GW * GH),
    muck: new Float32Array(GW * GH),
    solid: new Uint8Array(GW * GH),
    stalls: [],
    people: [],
    crews: Array.from({ length: CREW.count }, (_, i) => ({ x: 1 + i * 0.95, y: 19.1, job: 0, path: [] })),
    jobs: [],
    tractor: { x: TRACTOR.start[0], y: TRACTOR.start[1], angle: -Math.PI / 2, path: [], lead: 0, load: 0, ploughing: false },
    nextId: 1,
    mood: 0.7,
    moods: [],
    moans: newMoans(),
    left: 0,
    silentUntil: 0,
    offers: [],
    bill: [],
    hadBands: [],
    due: [],
    hadTroubles: [],
    asking: -1,
    marks: [],
    holes: [],
    wellies: [],
    tally: newTally(),
    lastPull: -99,
    run: 0,
    lastFlop: -99,
    results: [],
  }
  for (let x = 3; x < 12; x++) {
    for (let y = 0; y < 3; y++)
      w.solid[at(x, y)] = 1
  }
  const { river, bridges } = FIELDS[field]
  if (river !== null) {
    for (let x = 0; x < GW; x++) {
      if (!(bridges as readonly number[]).includes(x))
        w.solid[at(x, river)] = 1
    }
  }
  return w
}

export const stallOf = (w: Weekend, id: number): Stall | undefined => id > 0 ? w.stalls.find(stall => stall.id === id) : undefined
