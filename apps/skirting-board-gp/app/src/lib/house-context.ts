import type { RaceStage } from './race'
import { useOutletContext } from 'react-router'

/** What the house screen shares with the sheet open over it. */
export interface HouseContext {
  /** The live race, for the playtest frame-rate readout. Null where the phone cannot draw it. */
  stage: RaceStage | null
}

export function useHouse(): HouseContext {
  return useOutletContext<HouseContext>()
}
