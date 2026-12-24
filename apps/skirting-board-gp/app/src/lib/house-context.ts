import type { Plan, RaceId } from '@ld/skirting-board-gp-core'
import type { RaceStage } from './race'
import { useOutletContext } from 'react-router'

/** What the house screen shares with the sheet open over it. */
export interface HouseContext {
  /** The live race, for the playtest frame-rate readout. Null where the phone cannot draw it. */
  stage: RaceStage | null
  /** Closes the sheet and starts a race. */
  startRace: (race: RaceId, plan: Plan) => void
  /** Shows the story of the season again. */
  showSeason: () => void
  /** Shows how a year of the tour went again, from 1. */
  showYear: (year: number) => void
}

export function useHouse(): HouseContext {
  return useOutletContext<HouseContext>()
}
