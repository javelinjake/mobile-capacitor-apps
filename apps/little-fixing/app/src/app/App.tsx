import { isDone, village } from '@ld/little-fixing-core'
import { isNativePlatform } from '@ld/native'
import { useBackButton, useNativeFeel } from '@ld/native/react'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useEffect, useState } from 'react'
import { sayNo } from '@/features/buttons/asked'
import { getGame, useGame } from '@/game/game'
import { startCounts } from '@/lib/counts'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sounds'
import { rememberF } from '@/lib/the-f'
import { PlayPage } from '@/pages/PlayPage'
import { Mishap } from './Mishap'
import '@/assets/base.css'

const goBack = () => sayNo() || (getGame()?.session.goBack() ?? false)

/** The game itself. `Opening` draws it once it has come and your village has been read back. */
export function App() {
  useKnownF()
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off.
  useNativeFeel(haptics)
  // Android's Back closes what is open, one layer at a time. With nothing open the app goes away as usual.
  useBackButton({ onBack: goBack, onExit: goBack })

  useEffect(() => {
    void startCounts().catch(() => {})
  }, [])

  useEffect(() => {
    const stop = () => getGame()?.session.stop()
    window.addEventListener('pointerup', sound.wake)
    window.addEventListener('keydown', sound.wake)
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', stop)
    return () => {
      window.removeEventListener('pointerup', sound.wake)
      window.removeEventListener('keydown', sound.wake)
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', stop)
    }
  }, [])

  return (
    <>
      <Mishap><PlayPage /></Mishap>
      <UpdatePrompt />
    </>
  )
}

/** Tells the first screen whether to draw the F, for the next time the game is opened. */
function useKnownF() {
  const game = useGame()
  useEffect(() => {
    if (!game)
      return
    const { session } = game
    const keep = () => rememberF(isDone(village, session.getShown().save, 'missing-f'))
    keep()
    return session.subscribe(keep)
  }, [game])
}

/** A new version of the web app is ready. Your village is kept, so it can start again at any time. */
function UpdatePrompt() {
  const sw = useServiceWorker({ enabled: !isNativePlatform() && import.meta.env.VITE_BUILD_TARGET !== 'native' })
  const [isDismissed, setDismissed] = useState(false)
  return <ReloadPrompt needRefresh={sw.needRefresh && !isDismissed} blocked={false} onUpdate={() => void sw.update()} onDismiss={() => setDismissed(true)} />
}
