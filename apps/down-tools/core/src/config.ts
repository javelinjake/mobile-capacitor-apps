import type { CrewId, KitId, PerkId } from './ids'

/** What one piece of kit does. */
export type KitEffect
  /** Everybody digs this many times as fast. */
  = | { kind: 'dig', by: number }
  /** One of the crew digs this many times as fast. */
    | { kind: 'crew', who: CrewId, by: number }
  /** What you dig up sells for this many times as much. */
    | { kind: 'pay', by: number }
  /** Each tap also brings this share of a second of the crew's digging. */
    | { kind: 'tapShare', add: number }
  /** Each tap fills the hurry bar by this much more. */
    | { kind: 'hurryFill', add: number }
  /** The hurry bar drains at this share of its usual speed. */
    | { kind: 'hurryDrain', by: number }
  /** Flat out is this much faster again. */
    | { kind: 'hurryTop', add: number }
  /** The chance that a tap brings out a big lump. */
    | { kind: 'lumpChance', add: number }

export interface KitConfig {
  price: number
  effect: KitEffect
  /** Shown once this many courses are dug in this hole, or this one of the crew is hired. */
  needs: { course: number } | { crew: CrewId }
}

export interface PerkConfig {
  /** Know-how for the first level, and how many times dearer each one after is. */
  price: number
  dearer: number
  cap: number
  /** What a level adds. What it adds to is in `power.ts`. */
  step: number
}

export interface Balance {
  version: number
  /** Courses: the slabs of ground the hole goes down by. */
  course: {
    /** Pieces a course breaks into. */
    pieces: number
    /** Digging needed for the first course, and how many times harder each one is than the last. */
    work: number
    harder: number
    /** What the first course sells for, and how many times more each one does. Never less than `harder`, or digging down would pay worse. */
    pay: number
    richer: number
    /** How much of both growths wears off further down, so the last stretch is a race and not a wall. */
    easing: number
    /** Metres in the first course, and how many times deeper each one goes than the last. */
    metres: number
    longer: number
  }
  tool: {
    /** Swings a second he makes by himself. */
    swings: number
    /** Levels to a new tool, and how many times better a new tool is. */
    levels: number
    better: number
    price: number
    dearer: number
  }
  bucket: { levels: number, better: number, price: number, dearer: number, cap: number }
  /** Elbow grease: each level adds this share of a second of the crew's digging to a tap. */
  grease: { step: number, price: number, dearer: number, cap: number }
  lump: { chance: number, times: number }
  hurry: {
    full: number
    perTap: number
    /** How much of the bar drains in a second. */
    drain: number
    /** From this much of the bar, everybody works this many times as fast. Lowest first. */
    gears: { from: number, speed: number }[]
  }
  crew: Record<CrewId, { price: number, power: number }>
  crewDearer: number
  /** Levels at which one of the crew gets twice as fast: the ones listed, then one `every` so many. */
  milestones: { listed: number[], every: number }
  kit: Record<KitId, KitConfig>
  finds: {
    /** Courses that always have something in them in the very first hole, and what. */
    first: Record<number, string>
    /** The chance that any other course has something in it. */
    chance: number
    from: number
    /** What a find sells for: courses' worth of muck. */
    worth: number
    /** Copies found that earn each star. */
    stars: number[]
    /** What each star adds to what everything sells for, and a full shelf adds to everybody's digging. */
    starPay: number
    shelfDig: number
  }
  dave: { first: number, gap: number, wider: number, worth: number }
  places: { worth: number }
  away: { rate: number, capMs: number }
  knowHow: {
    /** The course you have to reach before filling in teaches you anything. */
    from: number
    first: number
    grows: number
    /** What each bit ever learned adds to everybody's digging, for good. */
    each: number
    /** Coming out of the other side teaches you this many times as much. */
    through: number
  }
  perks: Record<PerkId, PerkConfig>
}

/** Every number in the game. Tuned with `pnpm --filter @ld/down-tools-core pacing`. */
export const BALANCE: Balance = {
  version: 1,
  course: { pieces: 24, work: 60, harder: 1.1255, pay: 9, richer: 1.126, easing: 1.4e-5, metres: 0.25, longer: 1.02 },
  tool: { swings: 1.25, levels: 10, better: 3, price: 6, dearer: 1.4 },
  bucket: { levels: 10, better: 2, price: 150, dearer: 1.75, cap: 200 },
  grease: { step: 0.01, price: 900, dearer: 4.2, cap: 20 },
  lump: { chance: 0.04, times: 10 },
  hurry: {
    full: 100,
    perTap: 5,
    drain: 9,
    gears: [{ from: 0, speed: 1 }, { from: 30, speed: 1.5 }, { from: 65, speed: 2 }, { from: 92, speed: 3 }],
  },
  crew: {
    mole: { price: 30, power: 1 },
    dogs: { price: 800, power: 6 },
    nan: { price: 1.2e4, power: 40 },
    vac: { price: 2.2e5, power: 300 },
    kev: { price: 4.5e6, power: 2.4e3 },
    digger: { price: 1.1e8, power: 2.2e4 },
    pile: { price: 5e9, power: 3e5 },
    auger: { price: 5e11, power: 7e6 },
    laser: { price: 1e15, power: 1.5e9 },
    maureen: { price: 1e21, power: 3e13 },
  },
  crewDearer: 1.13,
  milestones: { listed: [10, 25, 50], every: 25 },
  kit: {
    gloves: { price: 250, effect: { kind: 'tapShare', add: 0.02 }, needs: { crew: 'mole' } },
    worms: { price: 900, effect: { kind: 'crew', who: 'mole', by: 3 }, needs: { crew: 'mole' } },
    flask: { price: 2.5e3, effect: { kind: 'hurryDrain', by: 0.75 }, needs: { course: 20 } },
    bone: { price: 9e3, effect: { kind: 'crew', who: 'dogs', by: 3 }, needs: { crew: 'dogs' } },
    barrow: { price: 2.2e4, effect: { kind: 'pay', by: 1.5 }, needs: { course: 35 } },
    kneepads: { price: 1.1e5, effect: { kind: 'crew', who: 'nan', by: 3 }, needs: { crew: 'nan' } },
    radio: { price: 3e5, effect: { kind: 'hurryFill', add: 1.5 }, needs: { crew: 'nan' } },
    sandwiches: { price: 9e5, effect: { kind: 'dig', by: 1.5 }, needs: { course: 70 } },
    bags: { price: 1.8e6, effect: { kind: 'crew', who: 'vac', by: 3 }, needs: { crew: 'vac' } },
    whistle: { price: 8e6, effect: { kind: 'hurryTop', add: 1 }, needs: { crew: 'kev' } },
    hivis: { price: 3.2e7, effect: { kind: 'crew', who: 'kev', by: 3 }, needs: { crew: 'kev' } },
    lumps: { price: 1e8, effect: { kind: 'lumpChance', add: 0.04 }, needs: { course: 120 } },
    skip: { price: 3e8, effect: { kind: 'pay', by: 2 }, needs: { course: 140 } },
    diesel: { price: 8e8, effect: { kind: 'crew', who: 'digger', by: 3 }, needs: { crew: 'digger' } },
    counterweight: { price: 2.4e10, effect: { kind: 'crew', who: 'pile', by: 3 }, needs: { crew: 'pile' } },
    biscuits: { price: 1.5e11, effect: { kind: 'dig', by: 2 }, needs: { course: 220 } },
    lorry: { price: 5e12, effect: { kind: 'pay', by: 2.5 }, needs: { course: 250 } },
    gearbox: { price: 8e12, effect: { kind: 'crew', who: 'auger', by: 3 }, needs: { crew: 'auger' } },
    megaphone: { price: 3e14, effect: { kind: 'hurryTop', add: 1 }, needs: { crew: 'auger' } },
    goggles: { price: 1.5e16, effect: { kind: 'crew', who: 'laser', by: 3 }, needs: { crew: 'laser' } },
    railway: { price: 1e18, effect: { kind: 'pay', by: 3 }, needs: { crew: 'laser' } },
    name: { price: 1.5e22, effect: { kind: 'crew', who: 'maureen', by: 3 }, needs: { crew: 'maureen' } },
    foreman: { price: 1e25, effect: { kind: 'dig', by: 3 }, needs: { crew: 'maureen' } },
    overtime: { price: 1e30, effect: { kind: 'dig', by: 4 }, needs: { crew: 'maureen' } },
  },
  finds: {
    first: { 2: 'marbles', 5: 'teapot', 9: 'gnome' },
    chance: 0.2,
    from: 3,
    worth: 4,
    stars: [1, 4, 12, 30],
    starPay: 0.02,
    shelfDig: 0.25,
  },
  dave: { first: 7, gap: 9, wider: 1.12, worth: 12 },
  places: { worth: 25 },
  away: { rate: 0.5, capMs: 8 * 3_600_000 },
  knowHow: { from: 90, first: 4, grows: 1.023, each: 0.05, through: 3 },
  perks: {
    arms: { price: 2, dearer: 2.1, cap: 40, step: 0.5 },
    prices: { price: 3, dearer: 2.2, cap: 40, step: 0.5 },
    mates: { price: 4, dearer: 2.4, cap: 15, step: 0.94 },
    eye: { price: 3, dearer: 2, cap: 20, step: 0.5 },
    start: { price: 5, dearer: 2.2, cap: 20, step: 15 },
    nights: { price: 4, dearer: 2.5, cap: 5, step: 0.1 },
    hours: { price: 3, dearer: 2.5, cap: 4, step: 4 * 3_600_000 },
    rhythm: { price: 4, dearer: 2.5, cap: 10, step: 0.005 },
  },
}

/** More than any bank balance or dig can be, and far below where a number stops adding up. */
export const MOST = 1e290
