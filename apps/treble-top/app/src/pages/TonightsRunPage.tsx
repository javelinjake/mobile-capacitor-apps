import type { Game } from '@ld/treble-top-core'
import { useGoBack } from '@ld/app-kit/router'
import { isOver } from '@ld/treble-top-core'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { RunScreen } from '@/features/run/RunScreen'
import { today } from '@/lib/clock'
import { TONIGHT } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { playNight } from '@/lib/save/play'
import { sendScore } from '@/lib/tables/scores'

/** Tonight’s one go. A run started before midnight is still that night’s, however late it finishes. */
export function TonightsRunPage() {
  const { nights, darts, cabinet } = useSave()
  const navigate = useNavigate()
  const goHome = useGoBack()
  const { state } = useLocation() as { state: { date?: string } | null }
  const [date] = useState(() => state?.date ?? today())
  const night = nights[date]
  if (!night)
    return <Navigate to={TONIGHT} replace />

  function play(game: Game) {
    playNight(date, game)
    if (isOver(game))
      void sendScore(date, game)
  }

  const backToTonight = () => void navigate(TONIGHT, { replace: true })
  return (
    <RunScreen
      play={night}
      set={darts}
      best={cabinet.best}
      onPlay={play}
      next={{ label: 'See how the table did', onPress: backToTonight }}
      onLeave={backToTonight}
      onHome={goHome}
    />
  )
}
