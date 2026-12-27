import type { Save } from '@ld/high-tide-core'
import { openEverything } from '@ld/high-tide-core'
import { useAppState, useDeepLinks, useNativeFeel } from '@ld/native/react'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isMockBuild } from '@/lib/build'
import { skipDays } from '@/lib/clock'
import { drawRealSlowly } from '@/lib/drawing/painter'
import { haptics } from '@/lib/haptics'
import { game, useSaveStatus, useSettings } from '@/lib/save/game'
import { setSoundAllowed, setSoundsAway, wakeSounds } from '@/lib/sounds/sounds'
import { tideSum } from '@/lib/tide/tide-sum'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { catchUp, startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for moving the date on, changing the save, and checking that this
// browser's water agrees with every other. A live build folds `isMockBuild` to false and drops it, and vite.config.ts
// fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __highTidePlaytest: {
      skipDays,
      tideSum,
      drawRealSlowly,
      openEverything: () => game.change(openEverything),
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
  const { onResume } = useAppState()
  useSounds()
  // Buttons sink when pressed and tick under the thumb, unless shaking is off in Settings.
  useNativeFeel(haptics)
  useDeepLinks(path => void router.navigate(path))

  useEffect(() => void startUp(), [])
  useEffect(() => onResume(() => void catchUp()), [onResume])

  if (status === 'loading')
    return <div className="app-shell">High Tide</div>
  return (
    <ToastProvider placement="top-center">
      {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} />}
      <UpdatePrompt />
    </ToastProvider>
  )
}
