import type { FieldStage } from './stage'
import { useOutletContext } from 'react-router'

/** What the screen shares with the sheets over it. */
export interface ScreenContext {
  /** The field being drawn, or null while it is being built. */
  stage: FieldStage | null
}

export const useScreen = () => useOutletContext<ScreenContext>()
