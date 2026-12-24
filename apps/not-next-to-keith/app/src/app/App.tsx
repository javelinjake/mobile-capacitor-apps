import type { Save } from '@ld/not-next-to-keith-core'
import { onNotificationTap } from '@ld/native/notifications'
import { useAppState, useNativeFeel } from '@ld/native/react'
import { useReducedEffects } from '@ld/react-utils'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isMockBuild } from '@/lib/build'
import { skipDays, today } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { weddingPlace } from '@/lib/places'
import { game, useSaveStatus, useSettings } from '@/lib/save/game'
import { REMINDER } from '@/lib/services/reminder-plan'
import { hushSounds } from '@/lib/sounds/sounds'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { catchUp, startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for moving the day on and changing the save. A live build folds
// `isMockBuild` to false and drops it, and vite.config.ts fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __keithPlaytest: {
      skipDays,
      save: () => game.getView().save,
      change: (part: Partial<Save>) => game.change(save => ({ ...save, ...part })),
    },
  })
}

function openTodaysWedding(type: string) {
  if (type === REMINDER)
    void router.navigate(weddingPlace(today()))
}

export function App() {
  const status = useSaveStatus()
  const { lessMovement } = useSettings()
  useReducedEffects(lessMovement ? 'on' : 'auto')
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off in Settings.
  useNativeFeel(haptics)
  const { isActive, onResume } = useAppState()

  useEffect(() => void startUp(), [])
  useEffect(() => hushSounds(!isActive), [isActive])
  useEffect(() => onResume(() => void catchUp()), [onResume])
  useEffect(() => status === 'ready' ? onNotificationTap(openTodaysWedding) : undefined, [status])

  if (status === 'loading')
    return <div className="app-shell">Not Next to Keith</div>
  return (
    <ToastProvider placement="top-center">
      {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} />}
      <UpdatePrompt />
    </ToastProvider>
  )
}
