import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { HOME } from '@/lib/places'
import { useSave } from '@/lib/save/game'

/** A screen about him. Without one, there is only the front door. */
export function WithStarter({ children }: { children: ReactNode }) {
  return useSave().starter ? children : <Navigate to={HOME} replace />
}
