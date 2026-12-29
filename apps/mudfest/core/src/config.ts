/**
 * Every number in Mudfest. The field is measured in squares: x runs across from 0 to 15, y runs down from the stage at 0
 * to the gate at 20. One little person stands for ten real ones, and one second here is one second in the hand.
 */
export const GW = 15
export const GH = 20
/** Mud is kept finer than the squares: four cells to a square each way, so a thumb-width of it can be shoved about. */
export const SUB = 4
export const MW = GW * SUB
export const MH = GH * SUB

/** The rules move in steps of a thirtieth of a second, whatever the screen manages. */
export const STEP = 1 / 30

export const DAY = {
  /** When the last band finishes, and how long after that anybody left is sent home. */
  seconds: 182,
  overtime: 40,
  firstBand: 14,
  bandPlays: 48,
  changeover: 12,
  /** A late band is this late. */
  late: 10,
  opensAt: 14 * 60,
  closesAt: 23 * 60,
} as const

export const DAYS = [
  { people: 110, rain: [[74, 116]], tickets: 0, boards: 45 },
  { people: 160, rain: [[24, 60], [118, 160]], tickets: 2400, boards: 60 },
  { people: 210, rain: [[0, 46], [84, 170]], tickets: 3600, boards: 90 },
] as const satisfies readonly { people: number, rain: readonly (readonly [number, number])[], tickets: number, boards: number }[]

export interface Field {
  id: string
  wet: number
  slope: number
  river: number | null
  bridges: readonly number[]
  /** Where the cows have been standing all week, and how far it spreads each way: mud from the minute the gates open. */
  bog: { x: number, y: number, wide: number, long: number }
  price: number
  stars: number
}

export const FIELDS = [
  { id: 'bottom', wet: 0.15, slope: 0, river: null, bridges: [], bog: { x: 7.5, y: 17.9, wide: 4.6, long: 1.9 }, price: 0, stars: 0 },
  { id: 'hill', wet: 0.15, slope: 0.0085, river: null, bridges: [], bog: { x: 7.5, y: 17.9, wide: 4.6, long: 1.9 }, price: 9000, stars: 4 },
  { id: 'meadow', wet: 0.45, slope: 0, river: 12, bridges: [2, 3, 11, 12], bog: { x: 7.5, y: 17.9, wide: 5, long: 2.1 }, price: 12000, stars: 5 },
] as const satisfies readonly Field[]

export const START_MONEY = 6000

export const KIT = {
  bar: { cost: 700, w: 2, h: 1, serves: 3, takes: 4.5, earns: 16, holds: 0 },
  loos: { cost: 450, w: 2, h: 1, serves: 4, takes: 5, earns: 0, holds: 22 },
  chips: { cost: 600, w: 2, h: 1, serves: 3, takes: 4, earns: 18, holds: 0 },
  slide: { cost: 400, w: 2, h: 3, serves: 2, takes: 2.6, earns: 4, holds: 0 },
  boards: { cost: 45, w: 1, h: 1, serves: 0, takes: 0, earns: 0, holds: 0 },
} as const

export const NEEDS = {
  /** Seconds to go from fine to unbearable. */
  dry: 100,
  full: 150,
  food: 150,
  /** How much of a bladder one drink fills. */
  drinkFills: 0.3,
  thirstyFans: 1.35,
  hungryFans: 1.4,
} as const

export const CROWD = {
  speed: 1.7,
  /** Deep mud takes this much of your speed. */
  mudSlows: 0.68,
  boardsHurry: 1.1,
  /** Give up on a line after this long, crosser than before. */
  patience: 26,
  gaveUpCosts: 0.1,
  /** How close people stand. */
  room: 0.29,
  /** Where the front of the stage ends: people this side of it are watching the band. */
  watchLine: 8.6,
  /** Seconds between working out which way is easiest. */
  looksRound: 2.5,
  /** How much a step or a line puts somebody off. */
  farCosts: 0.012,
  lineCosts: 0.045,
  staysPut: 0.12,
} as const

export const MOOD = {
  base: 0.56,
  watching: 0.05,
  band: 1.1,
  cap: 1.05,
  emptyStage: 0.08,
  thirsty: 0.26,
  bursting: 0.42,
  hungry: 0.2,
  queueing: 0.14,
  queueAfter: 10,
  mud: 0.32,
  mudFrom: 0.35,
  rain: 0.05,
  stuck: 0.25,
  /** Fresh off the slide, or out of the mud with a pop. */
  glad: 0.1,
  /** Mood drifts to where it is heading over about this many seconds. */
  drift: 11,
  stars: [0.45, 0.55, 0.64],
  /** What a drink, the loo and some chips are worth on their own. */
  served: { bar: 0.05, loos: 0.03, chips: 0.05, slide: 0 },
  turnedAway: 0.05,
} as const

export const MUD = {
  /** What one person adds to a soaked square by walking one square's width of it. */
  tread: 0.0143,
  dance: 0.003,
  jump: 0.012,
  /** The ground takes in rain this fast, and gives it up three times slower. */
  soak: 0.06,
  drain: 0.018,
  dries: 0.0006,
  overnight: 0.85,
  overnightBoards: 0.6,
  /** How deep the mud is in the middle of the bog by the gate, before it thins out at the edge. */
  bog: 1.5,
  /** Mud above 1 is a heap. Nothing piles higher than this. */
  heap: 3,
  /** How steep mud can stand before it slumps, dry and soaked, and how fast it goes. */
  /** Less than this does not splash. */
  splats: 0.12,
  stands: 0.55,
  standsWet: 0.22,
  oozes: 0.9,
  strawLeaves: 0.25,
  strawReach: 1.5,
  strawCost: 40,
  /** Boots carry mud on to the boards: how fast they pick it up, wipe it off, and dirty a board. */
  boots: 0.9,
  wipes: 0.5,
  dirties: 0.03,
  /** A filthy board is as bad as this much mud. */
  filthyBoard: 0.75,
  /** Rain rinses boards this fast, and a night takes this much off them. */
  rinses: 0.002,
  /** How fast clothes go brown, and how fast the rain washes them. */
  splashes: 0.05,
  washes: 0.004,
} as const

export const TRACTOR = {
  drives: 3.1,
  ploughs: 2.3,
  /** The slowest a full blade or a crowd in the way can make it, as a share of its speed. */
  slowest: 0.4,
  blade: 1.15,
  /** What the blade holds, in squares of solid mud, before it spills off both ends. */
  holds: 5,
  /** What it leaves behind on the ground. */
  leaves: 0.06,
  start: [12.6, 18.6],
  /** Tip a load this close to the hedge and it is gone. */
  hedge: 0.75,
  longest: 26,
} as const

export const SLIDE = {
  /** How much mud is in it when it arrives, and what a square of mud from the tractor adds. */
  starts: 0.3,
  perLoad: 0.13,
  rain: 0.0035,
  perRide: 0.011,
  /** Too little mud to slide on. */
  dry: 0.08,
  joy: 0.12,
  joyFull: 0.25,
  /** Seconds before anybody wants another go. */
  again: 70,
  want: 0.44,
  /** How much of that a really good band takes away. */
  bandBeats: 0.6,
} as const

export const FUN = {
  /** After a slide or a flop, mud does not bother you for this long. */
  glad: 42,
  stuckFrom: 0.7,
  stuckChance: 0.03,
  /** Straight off the bus nobody looks where they are going: this many times as likely, for this long after they turn up. */
  newStuck: 6,
  newFor: 12,
  stuckMost: 6,
  stuckFor: 16,
  /** Once out, nobody gets stuck again for this long. */
  stuckRest: 15,
  pullJoy: 0.2,
  pullCheer: 0.014,
  pullReach: 3,
  /** Pulls this close together count as a run, and each cheers people more than the last. */
  runWithin: 3.5,
  runMost: 5,
  loses: 0.55,
  flopFrom: 0.5,
  flopMood: 0.7,
  flopChance: 0.025,
  flopEvery: 1.4,
  flopFor: 1.1,
  flopSpeed: 3.2,
  flopJoy: 0.1,
  flopCheer: 0.012,
} as const

export const CREW = { count: 3, speed: 3 } as const

export const JOBS = {
  loos: 7,
  straw: 3,
  power: 8,
  barrel: 6,
  sheep: 9,
  gazebo: 5,
  move: 8,
} as const
