import type { Ground } from '@/lib/ground'
import { groupOf, isBeachOpen } from '@ld/high-tide-core'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { BeachesScreen } from '@/features/beaches/BeachesScreen'
import { ClipScreen } from '@/features/clip/ClipScreen'
import { PlayScreen } from '@/features/play/PlayScreen'
import { findBeach, scoopsLeftHere } from '@/lib/ground'
import { BEACHES, HOME, morePlace } from '@/lib/places'
import { game } from '@/lib/save/game'

export const BeachesPage = () => <BeachesScreen />

/** Where to go instead when a beach is not open. A link from a mate opens it whatever they have got to. */
function wayRound(ground: Ground, isFromAMate: boolean): string | undefined {
  if (isFromAMate || isBeachOpen(game.getView().save, ground.beach))
    return undefined
  return groupOf(ground.beach)?.opensAt === 'bought' && !game.getView().save.unlocked ? morePlace('link') : BEACHES
}

function Playing({ ground }: { ground: Ground }) {
  const navigate = useNavigate()
  const { state } = useLocation() as { state: { isAfterAd?: boolean } | null }
  const [params] = useSearchParams()
  // Asked once: rubbing out progress in another tab should not throw anybody off the beach they are on.
  const [instead] = useState(() => wayRound(ground, params.has('mate')))
  if (instead)
    return <Navigate to={instead} replace />
  return <PlayScreen ground={ground} isAfterAd={state?.isAfterAd === true} onBack={() => void navigate(HOME)} />
}

export function BeachPage() {
  const { id } = useParams()
  const ground = findBeach(id)
  return ground ? <Playing key={id} ground={ground} /> : <Navigate to={BEACHES} replace />
}

export function BeachClipPage() {
  const { id } = useParams()
  const ground = findBeach(id)
  const [scoops] = useState(() => ground && scoopsLeftHere(game.getView().save, ground))
  return ground && scoops ? <ClipScreen ground={ground} scoops={scoops} /> : <Navigate to={BEACHES} replace />
}
