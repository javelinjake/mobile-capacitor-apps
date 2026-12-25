import type { Telemetry } from '@ld/telemetry'

/** The eight things the game can count, and everything each one says. Nothing else is ever sent. */
export interface Counts {
  /** Where does it slow down? The first time only. */
  part_fitted: { part: string, day: number, minutes: number }
  /** Is the real pace close to the simulation? */
  area_opened: { area: string, minutes: number }
  /** Which clues don’t work? */
  wrong_plastic: { part: string, plastic: string }
  /** Do people use the bed? */
  day_ended: { day: number, minutes: number, how: 'slept' | 'nodded off' }
  /** Is money tight, or pointless? */
  place_bought: { place: string, day: number }
  /** Do people get as far as the tram? */
  ticket_seen: { minutes: number }
  /** Does the high street sell the village? */
  ticket_bought: { minutes: number }
  /** Who needs what? Which setting, and not what it was changed to. */
  setting_changed: { setting: string }
}

/** Counts one of them. */
export type Count = Telemetry<Counts>['track']
