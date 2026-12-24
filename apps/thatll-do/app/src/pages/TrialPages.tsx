import { goesLeft } from '@ld/thatll-do-core'
import { lazy, Suspense, useState } from 'react'
import { Navigate } from 'react-router'
import { trialWeekNow } from '@/lib/clock'
import { TRIAL } from '@/lib/places'
import { game } from '@/lib/save/game'

// The only screens that talk to a server, so what that takes loads with them.
const TrialArea = lazy(() => import('@/features/trial/TrialArea').then(({ TrialArea }) => ({ default: TrialArea })))
const TrialGoArea = lazy(() => import('@/features/trial/TrialArea').then(({ TrialGoArea }) => ({ default: TrialGoArea })))

/** The same green as the field that is about to be there. */
const Waiting = () => <div className="app-shell bg-grass" />

export function TrialPage() {
  return <Suspense fallback={<Waiting />}><TrialArea /></Suspense>
}

export function TrialGoPage() {
  // Asked once: the third go still has to show how it went.
  const [canGo] = useState(() => goesLeft(game.getView().save, trialWeekNow()) > 0)
  return canGo ? <Suspense fallback={<Waiting />}><TrialGoArea /></Suspense> : <Navigate to={TRIAL} replace />
}
