import type { Save } from '@ld/treble-top-core'
import { useAppState, useNativeFeel, useNetworkStatus } from '@ld/native/react'
import { PersistedQueryProvider } from '@ld/react-utils/query'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isMockBuild } from '@/lib/build'
import { skipDays } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { game, useSaveStatus, useSettings } from '@/lib/save/game'
import { setSoundAllowed, setSoundsAway, wakeSounds } from '@/lib/sounds/sounds'
import { persister, queryClient } from '@/lib/tables/query'
import { flushScores } from '@/lib/tables/scores'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { catchUp, startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for moving the date on and changing the save. A live build folds
// `isMockBuild` to false and drops it, and vite.config.ts fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __trebleTopPlaytest: {
      skipDays,
      save: () => game.getView().save,
      change: (part: Partial<Save>) => game.change(save => ({ ...save, ...part })),
    },
  })
}

function useSounds(isActive: boolean) {
  const { sound, crowd } = useSettings()
  useEffect(() => setSoundAllowed({ sound, crowd }), [sound, crowd])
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
  const { isActive, onResume } = useAppState()
  const { isOnline } = useNetworkStatus()
  useSounds(isActive)
  // Buttons sink when pressed and tick under the thumb, unless "Shake on a hit" is off in Settings.
  useNativeFeel(haptics)

  useEffect(() => void startUp(), [])
  useEffect(() => onResume(() => void catchUp()), [onResume])
  useEffect(() => {
    if (isOnline)
      flushScores()
  }, [isOnline])

  if (status === 'loading')
    return <div className="app-shell">Treble Top</div>
  return (
    <PersistedQueryProvider client={queryClient} persister={persister}>
      <ToastProvider placement="top-center">
        {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} />}
        <UpdatePrompt />
      </ToastProvider>
    </PersistedQueryProvider>
  )
}
