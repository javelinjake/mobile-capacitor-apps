/** A value at a moment. Between two points it changes in a straight line. */
export type Point = [second: number, gigawatts: number]

/** A moment when the whole country does the same thing at once. */
export interface Surge {
  /** What the moment is called: "half-time". */
  name: string
  /** The second it starts. */
  at: number
  /** How big it gets, in GW. */
  size: number
  /** Seconds from the start to the top. */
  rise: number
  /** How slowly it fades after the top. After this many seconds about a third is left. */
  fade: number
  /** What everybody is switching on: "1.4 million kettles". */
  kettles: string
}

export const CONTROLS = ['gas', 'hydro', 'imports'] as const
export type Control = typeof CONTROLS[number]

/** Everything the grid needs to know about a day. What the day says to the player is in days/types.ts. */
export interface GridDay {
  seconds: number
  /** The slow curve under the surges. */
  demand: Point[]
  surges: Surge[]
  wind: Point[]
  /** The size of a big gust, in GW. */
  gusts: number
  /** A drop here is a station tripping. */
  nuclear: Point[]
  controls: readonly Control[]
  /** False when the reservoir is frozen: what is in it is all there is. */
  reservoirRefills: boolean
}

/** What the player is asking for. */
export interface Wants {
  gas: number
  hydro: boolean
  imports: number
}

/** The weather for one go at a day, made from a single number so the same number always gives the same wind. */
export interface Gusts {
  slow: number
  quick: number
}

export interface Totals {
  /** Thousands of pounds. */
  cost: number
  /** Tonnes. */
  carbon: number
  /** Seconds spent in the green band. */
  steady: number
  blackouts: number
}

/** The whole country at one moment. */
export interface Grid {
  second: number
  hertz: number
  gas: number
  hydro: number
  /** GW for a second. Full is RESERVOIR_SIZE. */
  reservoir: number
  imports: number
  /** Imports asked for and not fully arrived, in the order they were asked for. */
  onTheWay: { lands: number, to: number }[]
  /** Dark towns, in the order they went dark. */
  dark: { town: number, until: number }[]
  windOffUntil: number
  totals: Totals
}
