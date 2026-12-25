import type { Save } from '@ld/two-point-two-core'
import { useAppState, useDeepLinks, useNativeFeel } from '@ld/native/react'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isMockBuild } from '@/lib/build'
import { skipDays } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { game, useSaveStatus, useSettings } from '@/lib/save/game'
import { checkWhatIsOwned } from '@/lib/services/shop'
import { setSoundAllowed, setSoundsAway, wakeSounds } from '@/lib/sounds/sounds'
import { useLessMovement } from '@/lib/use-less-movement'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for moving the date on and changing the save. A live build folds
// `isMockBuild` to false and drops it, and vite.config.ts fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __twoPointTwoPlaytest: {
      skipDays,
      save: () => game.getView().save,
      change: (part: Partial<Save>) => game.change(save => ({ ...save, ...part })),
    },
  })
}

function useSounds() {
  const { sound } = useSettings()
  const { isActive } = useAppState()
  useEffect(() => setSoundAllowed(sound), [sound])
  useEffect(() => setSoundsAway(!isActive), [isActive])
  useEffect(() => {
    // A phone only lets an app make a noise from a press, so every press is asked. Safari counts a finger coming up.
    const presses = ['pointerdown', 'pointerup', 'keydown'] as const
    presses.forEach(press => window.addEventListener(press, wakeSounds))
    return () => presses.forEach(press => window.removeEventListener(press, wakeSounds))
  }, [])
}

export function App() {
  const status = useSaveStatus()
  const { onResume } = useAppState()
  useSounds()
  useLessMovement()
  // Buttons sink when pressed and tick under the thumb, unless “Clicks” is off in Settings.
  useNativeFeel(haptics)
  useDeepLinks(path => void router.navigate(path))

  useEffect(() => void startUp(), [])
  useEffect(() => onResume(() => void checkWhatIsOwned()), [onResume])

  if (status === 'loading')
    return <div className="app-shell">Two Point Two</div>
  return (
    <ToastProvider placement="top-center">
      {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} />}
      <UpdatePrompt />
    </ToastProvider>
  )
}
