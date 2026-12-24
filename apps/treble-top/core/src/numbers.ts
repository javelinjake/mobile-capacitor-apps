/** Every number in the game. Distances on the board are in real millimetres, and a finger moves in pixels a millisecond. */

/** A real dartboard, as distances from the middle. */
export const BOARD = {
  bull: 6.35,
  outer: 15.9,
  trebleFrom: 99,
  trebleTo: 107,
  doubleFrom: 162,
  edge: 170,
} as const

export const THROW = {
  /** Only this much of the end of a swipe is read, so sliding about first doesn’t count as part of the throw. */
  readMs: 90,
  /** Anything shorter or slower to happen is a tap or a wobble. */
  leastMs: 12,
  leastLength: 24,
  /** How much of a swipe has to go up, or it’s sideways. */
  leastUp: 0.5,
  /** The speed that lands on the sight, in pixels a millisecond on a board 390 pixels wide. */
  goodSpeed: 1.55,
  powerCurve: 1.6,
  mostPower: 1.6,
  /** How far off a bad flick lands, in millimetres. */
  upPerPower: 55.8,
  sidePerRadian: 80.6,
  sidePerBend: 1.1,
  /** The little bit of luck in every dart. */
  wander: 5,
  wanderSpread: 1.15,
  /** Darts land to the nearest hundredth of a millimetre, so what is written down is what was scored. */
  roundTo: 100,
} as const

export const SIGHT = {
  /** Where it rests before the first dart: on the treble 20’s near side. */
  start: { x: 0, y: -80 },
  /** For a left thumb: across the board from it. */
  startLeftHanded: { x: 47, y: -65 },
  /** How far it moves for each millimetre the finger does. */
  gain: 0.8,
  /**
   * The sight is locked until a finger is clearly sliding, which is this far from where it rested. Going up it could be a
   * flick, which starts slowly too, so then it also has to be going no quicker than this, this long after it first moved.
   */
  slideFrom: 8,
  slideAfterMs: 110,
  slideUpSpeed: 0.35,
  /** What it missed while waiting is made up over about this long, rather than in a jump. */
  catchUpMs: 60,
  /** Quicker than this is a flick, not a slide. Measured over a few points, as one alone can be a jump. */
  slideSpeed: 0.55,
  speedOverMs: 20,
  /** A finger is resting while it goes no further than this. Rest this long after a slide and the sight locks again. */
  restWithin: 3,
  restMs: 260,
  furthest: 165,
  /** A flick straight out of a slide has already dragged the sight, so it goes back to where it was this long before. */
  lookBackMs: 110,
  /** Points of the finger’s path kept. */
  keep: 60,
  /** Arrow keys. */
  keyStep: 6,
  keyFurthest: 150,
  /** The board on the design is 390 pixels wide, and this many of them are a millimetre. */
  pixelsPerMm: 152 / 170,
  boardPixels: 390,
} as const

/** Tap to throw: a bar that goes to and fro. */
export const BAR = {
  thereAndBackMs: 1500,
  /** How hard the ends of the bar throw. */
  curve: 0.75,
  /** A tap has no angle of its own, so it is given a little one. */
  angleSpread: 0.05,
} as const

/** What a flick is told it was. */
export const WEIGHT = { good: 0.16 } as const

/** Flick strength, for short or stiff thumbs: what counts as good weight, as a share of the usual. */
export const STRENGTH = { least: 0.5, usual: 1, most: 1.6, step: 0.05, warmUpThrows: 3 } as const

export const RUN = {
  matchesInAPub: 3,
  turnsInAMatch: 3,
  dartsInATurn: 3,
  choices: 3,
  targets: [150, 190, 235, 290, 355, 420, 510, 620, 740],
  targetsRoundTo: 5,
} as const

export const MAT = {
  fatTrebles: { numbers: [20, 1, 5], wider: 2 },
  fatDoubles: { deeper: 8 },
  bigBull: { bull: 6.35, outer: 15.9 },
  luckySevens: { number: 7, more: 20 },
  goodNeighbours: { numbers: [1, 5], countAs: 20 },
  luckyRim: { further: 20 },
  lowRoad: { under: 10, times: 3 },
  redLight: { more: 15 },
  spareDart: { darts: 1 },
  heavyTips: { wander: 0.5 },
  magnetTips: { pull: 0.3 },
  straightFlights: { side: 0.5 },
  slowHand: { up: 0.67 },
  goldenDart: { times: 3 },
  lastOrders: { times: 3 },
  twinTips: { every: 4, times: 2 },
  boomerang: { misses: 2 },
  freeSample: { darts: 1 },
  oddJob: { more: 12 },
  evenMoney: { more: 8 },
  hatTrick: { inARow: 3, more: 60 },
  roundTheClock: { more: 8 },
  sameAgain: { more: 14 },
  trebleTrouble: { more: 1 },
  doubleBubble: { more: 2 },
  bullMarket: { more: 12 },
  tonUp: { from: 100, more: 40 },
  smallChange: { more: 6 },
  warmingUp: { more: 2 },
  bigFinish: { toGet: 60, times: 2 },
  neatPair: { within: 12, more: 20 },
  secondWind: { under: 40 },
  onTheHouse: { target: 0.92 },
  onTheSlate: { upTo: 60 },
  dogLeg: { points: 25 },
  theRegular: { choices: 1 },
  lockIn: { lives: 1 },
  chalkDust: { roundTo: 10 },
} as const

export const LANDLORD = {
  bigSheila: { shut: 55 },
  theTwins: { ease: 0.8 },
  spinningNorm: { ease: 0.95, places: 1 },
  dimDot: { ease: 0.85, wander: 1.45 },
  oldStan: { ease: 0.68, dartsInATurn: 2 },
  trebleTrev: { ease: 0.5 },
} as const
