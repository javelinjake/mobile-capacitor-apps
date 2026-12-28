import { telemetry } from './telemetry'

/** The six things counted, and only for somebody who has said yes in Settings. No names, and nothing about who. */
export interface CountedEvents {
  day_opened: undefined
  /** Which lap of the day it was. */
  lap_finished: { number: number }
  best_beaten: undefined
  crew_joined: undefined
  season_seen: undefined
  season_bought: undefined
}

export const count: typeof telemetry.track = (...event) => telemetry.track(...event)
