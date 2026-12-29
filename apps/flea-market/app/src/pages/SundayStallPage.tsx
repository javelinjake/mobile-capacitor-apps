import { lookAt, playFair } from '@ld/flea-market-core'
import { useMemo } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { StallScreen } from '@/features/stall/StallScreen'
import { useSundays } from '@/lib/clock'
import { SUNDAYS } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { faceFair, packUpFair, tapFair } from '@/lib/save/play'
import { sendGo } from '@/lib/tables/goes'

/** The one go at a Sunday. It is the day it was opened, even if midnight comes while it is still going. */
export function SundayStallPage() {
  const { latest } = useSundays()
  const { state } = useLocation() as { state: { date?: string } | null }
  const date = state?.date ?? latest
  const { fairs, unlocked } = useSave()
  const navigate = useNavigate()
  const go = fairs[date]
  const day = useMemo(() => go ? playFair(date, go.moves) : null, [date, go])

  if (!go || go.isPackedUp || !day)
    return <Navigate to={SUNDAYS} replace />

  function leave() {
    void navigate(SUNDAYS, { replace: true })
  }

  return (
    <StallScreen
      stall={{ title: 'Sunday', view: lookAt(day), facing: go.facing, isFair: true, hasMade: true, hasSold: true, tap: move => tapFair(date, day, move), face: facing => faceFair(date, facing) }}
      onBack={leave}
      onPackUp={() => {
        packUpFair(date)
        void sendGo(date, go.moves)
        leave()
      }}
      packing={{ isDay: false, body: `You only get one go${unlocked ? ' each Sunday' : ''}, and this is it.` }}
    />
  )
}
