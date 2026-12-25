import { useState } from 'react'
import { Navigate } from 'react-router'
import { OrphanScreen } from '@/features/start/OrphanScreen'
import { HOME } from '@/lib/places'
import { useSave } from '@/lib/save/game'

/** One jar each, so there is no adopting a second. Somebody taking one home has him before they have left the screen. */
export function OrphanPage() {
  const { starter } = useSave()
  const [hadOne] = useState(starter !== null)
  return hadOne ? <Navigate to={HOME} replace /> : <OrphanScreen />
}
