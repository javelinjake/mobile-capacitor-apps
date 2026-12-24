import { useAppState, useNativeFeel } from '@ld/native/react'
import { useReducedEffects } from '@ld/react-utils'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isTestBuild } from '@/lib/build'
import { game, useGame } from '@/lib/game/game'
import { haptics } from '@/lib/haptics'
import { useLessMovement } from '@/lib/less-movement'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for tests to move time on and change the save. A release build folds
// `isTestBuild` to false and drops it, and vite.config.ts fails the build if the name is left.
if (isTestBuild)
  Object.assign(globalThis, { __theQueueTesting: game })

/** Saves and stops when the app goes away, and counts the time away when it's back. */
function useSaveOnLeaving() {
  const { isActive } = useAppState()
  useEffect(() => {
    void (isActive ? game.resume() : game.pause())
  }, [isActive])

  useEffect(() => {
    const leave = () => void game.pause()
    window.addEventListener('pagehide', leave)
    return () => window.removeEventListener('pagehide', leave)
  }, [])
}

export function App() {
  const status = useGame(view => view.status)
  useReducedEffects(useLessMovement() ? 'on' : 'off')
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off in Settings.
  useNativeFeel(haptics)
  useSaveOnLeaving()
  useEffect(() => void startUp(), [])

  if (status === 'loading')
    return <div className="app-shell">The Queue</div>
  return (
    <ToastProvider placement="top-center">
      {/* At once, not as a transition: React lets the taps and ticks, many a second, go first, and on a slow phone Settings
          would not open until the player stopped tapping. */}
      {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} />}
      <UpdatePrompt />
    </ToastProvider>
  )
}
