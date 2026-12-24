import type { Save } from '@ld/thatll-do-core'
import { useAppState, useNativeFeel } from '@ld/native/react'
import { useReducedEffects } from '@ld/react-utils'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isMockBuild } from '@/lib/build'
import { skipDays } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { game, useSaveStatus, useSettings } from '@/lib/save/game'
import { setSoundAllowed, setSoundsAway, wakeSounds } from '@/lib/sounds/sounds'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { catchUp, startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for moving the date on and changing the save. A live build folds
// `isMockBuild` to false and drops it, and vite.config.ts fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __thatllDoPlaytest: {
      skipDays,
      save: () => game.getView().save,
      change: (part: Partial<Save>) => game.change(save => ({ ...save, ...part })),
    },
  })
}

/** What Settings changes everywhere at once: movement and sound. */
function useComforts() {
  const { lessMovement, baas } = useSettings()
  useReducedEffects(lessMovement ? 'on' : 'auto')

  useEffect(() => setSoundAllowed(baas), [baas])

  useEffect(() => {
    // A phone only lets an app make a noise from a press, so every press is asked.
    window.addEventListener('pointerdown', wakeSounds)
    window.addEventListener('keydown', wakeSounds)
    return () => {
      window.removeEventListener('pointerdown', wakeSounds)
      window.removeEventListener('keydown', wakeSounds)
    }
  }, [])
}

export function App() {
  const status = useSaveStatus()
  const { isActive, onResume } = useAppState()
  useComforts()
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off in Settings.
  useNativeFeel(haptics)

  useEffect(() => void startUp(), [])
  useEffect(() => setSoundsAway(!isActive), [isActive])
  useEffect(() => onResume(() => void catchUp()), [onResume])

  if (status === 'loading')
    return <div className="app-shell">That’ll Do</div>
  return (
    <ToastProvider placement="top-center">
      {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} />}
      <UpdatePrompt />
    </ToastProvider>
  )
}
