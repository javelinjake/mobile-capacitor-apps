import type { Save } from '@ld/any-other-business-core'
import { useAppState, useNativeFeel } from '@ld/native/react'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { Opening } from '@/components/Opening'
import { isMockBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { game, useSaveStatus } from '@/lib/save/game'
import { shop } from '@/lib/services/shop'
import { hushSounds } from '@/lib/sounds/sounds'
import { useLessMovement } from '@/lib/use-less-movement'
import { preloadPages } from '@/routes/pages'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for changing the save. A live build folds `isMockBuild` to false
// and drops it, and vite.config.ts fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __aobPlaytest: {
      save: () => game.getView().save,
      change: (part: Partial<Save>) => game.change(save => ({ ...save, ...part })),
    },
  })
}

export function App() {
  const status = useSaveStatus()
  useLessMovement()
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off in Settings.
  useNativeFeel(haptics)
  const { isActive, onResume } = useAppState()

  useEffect(() => void startUp(), [])
  useEffect(() => preloadPages(), [])
  useEffect(() => hushSounds(!isActive), [isActive])
  useEffect(() => onResume(() => void shop.checkOwned()), [onResume])

  if (status === 'loading')
    return <Opening />
  return (
    <ToastProvider placement="top-center">
      {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} />}
      <UpdatePrompt />
    </ToastProvider>
  )
}
