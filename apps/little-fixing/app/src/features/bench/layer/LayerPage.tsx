import type { SkillPageProps } from '../skill-page'
import { useState } from 'react'
import { usePrefs } from '@/lib/prefs'
import { CornersPage } from './CornersPage'
import { LinePage } from './LinePage'

/**
 * The first layer, as the print starts: a line to lay with a steady hand, or four corners to set with nothing moving at
 * all. "Steady hands" in Settings opens it on the corners, and each has a button for the other.
 */
export function LayerPage({ bench }: SkillPageProps) {
  const { hasSteadyHands } = usePrefs()
  const [isCorners, setCorners] = useState(hasSteadyHands)
  return isCorners
    ? <CornersPage bench={bench} onOther={() => setCorners(false)} />
    : <LinePage bench={bench} onOther={() => setCorners(true)} />
}
