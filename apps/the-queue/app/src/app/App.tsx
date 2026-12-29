import { useAppState, useNativeFeel, usePhoneTextSize } from '@ld/native/react'
import { useReducedEffects } from '@ld/react-utils'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isTestBuild } from '@/lib/build'
import { clocks } from '@/lib/clock'
import { game, useGame } from '@/lib/game/game'
import { haptics } from '@/lib/haptics'
import { useLessMovement } from '@/lib/less-movement'
import { clearReminders, setReminders } from '@/lib/reminders'
import { checkForAYes } from '@/lib/services/shop'
import { startSounds } from '@/lib/sounds/sounds'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for tests to move time on and change the save. A release build folds
// `isTestBuild` to false and drops it, and vite.config.ts fails the build if the name is left.
if (isTestBuild)
  Object.assign(globalThis, { __theQueueTesting: game })

async function leave() {
  await game.pause()
  const { status, save } = game.getView()
  if (status === 'ready' && save.settings.reminder && save.step === 'playing')
    await setReminders(save.queue, clocks.wall())
}

/** Saves, stops and goes quiet when the app goes away, and counts the time away when it's back. */
function useLeaving() {
  const { isActive } = useAppState()
  useEffect(() => {
    if (!isActive) {
      void leave()
      return
    }
    void game.resume()
    void clearReminders(clocks.wall())
    void game.boot().then(checkForAYes)
    return startSounds()
  }, [isActive])

  useEffect(() => {
    const pause = () => void game.pause()
    window.addEventListener('pagehide', pause)
    return () => window.removeEventListener('pagehide', pause)
  }, [])
}

export function App() {
  const status = useGame(view => view.status)
  useReducedEffects(useLessMovement() ? 'on' : 'off')
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off in Settings.
  useNativeFeel(haptics)
  usePhoneTextSize()
  useLeaving()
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
