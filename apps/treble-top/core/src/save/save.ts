import type { Cabinet, DartsId } from '../cabinet/cabinet'
import type { Game } from '../run/game'
import { EMPTY_CABINET } from '../cabinet/cabinet'
import { STRENGTH } from '../numbers'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_VERSION = 1 as const

export interface Settings {
  /** A moving bar instead of a flick. */
  tapToThrow: boolean
  /** What counts as good weight, as a share of the usual. */
  strength: number
  leftHanded: boolean
  sayTheScore: boolean
  /** A pattern on the red beds. */
  markRedBeds: boolean
  sound: boolean
  crowd: boolean
  /** Anonymous counts, off until allowed. */
  shareCounts: boolean
}

export const FIRST_SETTINGS: Settings = {
  tapToThrow: false,
  strength: STRENGTH.usual,
  leftHanded: false,
  sayTheScore: false,
  markRedBeds: false,
  sound: true,
  crowd: true,
  shareCounts: false,
}

/** A run, and the cabinet as it was when it started, so the end of it can say what is new. */
export interface Play { game: Game, cabinetBefore: Cabinet }

/** Everything the phone remembers. */
export interface Save {
  version: typeof SAVE_VERSION
  cabinet: Cabinet
  /** The ones being thrown. */
  darts: DartsId
  /** The run to carry on with, or the last one, until a new one is started. */
  play: Play | null
  /** Tonight’s runs, by date. There is one go at each. Only the newest few are kept. */
  nights: Record<string, Play>
  /** The first tonight’s run opened is free. This is its date. */
  freeNight: string | null
  /** The one purchase. */
  unlocked: boolean
  /** The buy screen has come up by itself after The Anchor’s landlord. It only does that once. */
  offered: boolean
  /** The throw has been taught, and three thrown to warm up. */
  warmedUp: boolean
  /** A first name, given only when joining a table. */
  name: string
  settings: Settings
}

export function newSave(): Save {
  return {
    version: SAVE_VERSION,
    cabinet: EMPTY_CABINET,
    darts: 'brass',
    play: null,
    nights: {},
    freeNight: null,
    unlocked: false,
    offered: false,
    warmedUp: false,
    name: '',
    settings: FIRST_SETTINGS,
  }
}
