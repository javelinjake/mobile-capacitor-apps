import type { Save } from '@ld/mother-dough-core'
import { onNotificationTap } from '@ld/native/notifications'
import { useAppState, useDeepLinks, useNativeFeel, useNetworkStatus } from '@ld/native/react'
import { PersistedQueryProvider } from '@ld/react-utils/query'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isMockBuild } from '@/lib/build'
import { skipTime } from '@/lib/clock'
import { flushJar } from '@/lib/family/jar-copies'
import { persister, queryClient } from '@/lib/family/query'
import { haptics } from '@/lib/haptics'
import { HOME } from '@/lib/places'
import { game, readSave, useSaveStatus, useSettings } from '@/lib/save/game'
import { setSoundAllowed, setSoundsAway, wakeSounds } from '@/lib/sounds/sounds'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { catchUp, lookForHim, startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for moving the time on and changing the save. A live build folds
// `isMockBuild` to false and drops it, and vite.config.ts fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __motherDoughPlaytest: {
      skipTime,
      save: readSave,
      change: (part: Partial<Save>) => game.change(save => ({ ...save, ...part })),
    },
  })
}

function useSounds(isActive: boolean) {
  const { sound } = useSettings()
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
  const { lessMovement } = useSettings()
  const { isActive, onResume } = useAppState()
  const { isOnline } = useNetworkStatus()
  useSounds(isActive)
  // Buttons sink when pressed and tick under the thumb, unless "Vibration" is off in Settings.
  useNativeFeel(haptics)
  // Somebody's link, opened in the app.
  useDeepLinks(path => void router.navigate(path))

  useEffect(() => void startUp(), [])
  useEffect(() => onNotificationTap(() => void router.navigate(HOME)), [])
  useEffect(() => onResume(() => void catchUp()), [onResume])
  useEffect(() => {
    if (isOnline)
      flushJar()
  }, [isOnline])
  useEffect(() => {
    document.documentElement.classList.toggle('less-movement', lessMovement)
  }, [lessMovement])

  if (status === 'loading')
    return <div className="app-shell">mother dough</div>
  return (
    <PersistedQueryProvider client={queryClient} persister={persister}>
      <ToastProvider placement="top-center">
        {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} onStartAgain={() => void lookForHim()} />}
        <UpdatePrompt />
      </ToastProvider>
    </PersistedQueryProvider>
  )
}
