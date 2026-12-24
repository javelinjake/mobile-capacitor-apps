import { useGoBack } from '@ld/app-kit/router'
import { isAtTheDoor } from '@ld/treble-top-core'
import { Navigate } from 'react-router'
import { RunScreen } from '@/features/run/RunScreen'
import { HOME, unlockPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { playRun, startRun } from '@/lib/save/play'

/** The run on this phone. At the door of a pub that hasn’t been paid for, it waits while the game is offered. */
export function RunPage() {
  const { play, darts, cabinet } = useSave()
  const goBack = useGoBack()
  if (!play)
    return <Navigate to={HOME} replace />
  if (isAtTheDoor(play.game))
    return <Navigate to={unlockPlace('door')} replace />
  return (
    <RunScreen
      play={play}
      set={darts}
      best={cabinet.best}
      onPlay={playRun}
      next={{ label: 'Have another go', onPress: startRun }}
      onLeave={goBack}
      onHome={goBack}
    />
  )
}
