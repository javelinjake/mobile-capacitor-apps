/** The shapes the rules work on: the village (fixed, from village.json) and the save (one player's game). */

export type AreaId = 'home' | 'street' | 'harbour' | 'allotments' | 'pier' | 'station' | 'works' | 'observatory' | 'lighthouse'
export type PlaceId = 'box-room' | 'garage' | 'shop' | 'works-1' | 'works-2' | 'works-3'
export type PlasticId = 'PLA' | 'PETG' | 'TPU' | 'ASA' | 'Nylon'

export interface Part {
  id: string
  number: number
  name: string
  /** How many come in one print, for a set of hooks or clips. */
  count?: number
  who: string
  /** Where it is broken. */
  area: AreaId
  /** Where the person asks, when that is not where it is broken. */
  askAt?: AreaId
  clue: string
  plastic: PlasticId
  sizes: { name: string, mm: number }[]
  /** Village minutes for one print. */
  minutes: number
  /** Needs the large printer and three prints' worth of plastic. */
  big: boolean
  pays: number
  sells: number
  /** Parts that have to be fitted first. */
  needs: string[]
  opens?: AreaId
  /** The smallest place of work this job waits for. */
  place?: PlaceId
  /** Only the lens gear: printed and fitted in pieces. */
  pieces?: number
}

export interface Village {
  areas: { id: AreaId, name: string }[]
  /** Smallest first. */
  places: { id: PlaceId, name: string, costs: number, printers: number }[]
  /** `inShort` is what fits on a button. */
  plastics: { id: PlasticId, costs: number, goodFor: string, inShort: string }[]
  parts: Part[]
}

export interface Print {
  part: string
  plastic: PlasticId
}

export interface Printer {
  id: string
  kind: 'small' | 'large' | 'travelling'
  /** What it is printing, and the village minutes left. */
  job: (Print & { left: number, takes: number }) | null
}

/** The whole state of a game. If it is not in here, it does not survive closing the app. */
export interface Save {
  version: 1
  day: number
  /** Since midnight, so 420 is 7am. Runs past 1,440 up to 1am. */
  minute: number
  cash: number
  open: AreaId[]
  place: PlaceId
  /** In the notebook, not fitted yet. */
  asked: string[]
  measured: string[]
  fitted: Record<string, { day: number, plastic: PlasticId, pieces: number }>
  /** Person to day. */
  lastFitted: Record<string, number>
  /** Fitted in the wrong plastic: the day each one gives way. */
  cracks: { part: string, day: number }[]
  printers: Printer[]
  /** Prints left of each plastic. */
  spools: Record<PlasticId, number>
  /** Finished, waiting at the printers. */
  shelf: Print[]
  carrying: Print[]
  canCarry: number
}

/** Why a print cannot start. */
export type WhyNot = 'busy' | 'not-measured' | 'too-big' | 'no-plastic' | 'quiet'
