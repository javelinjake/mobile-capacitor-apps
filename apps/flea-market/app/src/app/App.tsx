import type { Save } from '@ld/flea-market-core'
import { useAppState, useDeepLinks, useNativeFeel, useNetworkStatus } from '@ld/native/react'
import { useDoubleTapGuard } from '@ld/react-utils'
import { PersistedQueryProvider } from '@ld/react-utils/query'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { isMockBuild } from '@/lib/build'
import { skipDays } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { game, useSave, useSaveStatus } from '@/lib/save/game'
import { setHallSound, setSoundAllowed, setSoundsAway, wakeSounds } from '@/lib/sounds/sounds'
import { flushGoes } from '@/lib/tables/goes'
import { persister, queryClient } from '@/lib/tables/query'
import { router } from '@/routes/router'
import { SaveProblem } from './SaveProblem'
import { catchUp, startUp } from './start-up'
import { UpdatePrompt } from './UpdatePrompt'

// Development, tests and the playtest build: a hook for moving the date on and changing the save. A live build folds
// `isMockBuild` to false and drops it, and vite.config.ts fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __fleaMarketPlaytest: {
      skipDays,
      save: () => game.getView().save,
      change: (part: Partial<Save>) => game.change(save => ({ ...save, ...part })),
    },
  })
}

function useSounds(isActive: boolean) {
  const { settings: { voices, sounds, music }, jobsDone } = useSave()
  useEffect(() => setSoundAllowed({ voices, sounds, music }), [voices, sounds, music])
  useEffect(() => setHallSound(jobsDone), [jobsDone])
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
  // Buttons sink when pressed and tick under the thumb, unless “Buzz” is off in Settings.
  useNativeFeel(haptics)
  // The second half of a double tap never presses what has just appeared under it.
  useDoubleTapGuard()
  // An invite to a Sunday table, tapped in a message.
  useDeepLinks(path => void router.navigate(path))

  useEffect(() => void startUp(), [])
  useEffect(() => onResume(() => void catchUp()), [onResume])
  useEffect(() => {
    if (isOnline)
      flushGoes()
  }, [isOnline])

  if (status === 'loading')
    return <div className="app-shell">Flea Market</div>
  return (
    <PersistedQueryProvider client={queryClient} persister={persister}>
      <ToastProvider placement="top-center">
        {status === 'ready' ? <RouterProvider router={router} useTransitions={false} /> : <SaveProblem kind={status} />}
        <UpdatePrompt />
      </ToastProvider>
    </PersistedQueryProvider>
  )
}
