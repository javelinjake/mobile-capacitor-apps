import { hideSplashScreen, isNativePlatform } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { useBackButton, useNativeFeel } from '@ld/native/react'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useEffect, useLayoutEffect, useState } from 'react'
import { sayNo } from '@/features/buttons/asked'
import { getGame, openGame } from '@/game/game'
import { startCounts } from '@/lib/counts'
import { haptics } from '@/lib/feedback'
import { usePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sounds'
import { PlayPage } from '@/pages/PlayPage'
import { Mishap } from './Mishap'

const goBack = () => sayNo() || (getGame()?.session.goBack() ?? false)

export function App() {
  const { wayUp, words } = usePrefs()
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off.
  useNativeFeel(haptics)
  // Android's Back closes what is open, one layer at a time. With nothing open the app goes away as usual.
  useBackButton({ onBack: goBack, onExit: goBack })

  useEffect(() => {
    void openGame().finally(() => void hideSplashScreen())
    void startCounts().catch(() => {})
  }, [])

  useEffect(() => {
    void lockOrientation(wayUp)
  }, [wayUp])

  // On the document and not the village, so a question drawn over everything is in the letters you chose as well.
  useLayoutEffect(() => {
    document.body.dataset.words = words
    return () => {
      delete document.body.dataset.words
    }
  }, [words])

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

/** A new version of the web app is ready. Your village is kept, so it can start again at any time. */
function UpdatePrompt() {
  const sw = useServiceWorker({ enabled: !isNativePlatform() && import.meta.env.VITE_BUILD_TARGET !== 'native' })
  const [isDismissed, setDismissed] = useState(false)
  return <ReloadPrompt needRefresh={sw.needRefresh && !isDismissed} blocked={false} onUpdate={() => void sw.update()} onDismiss={() => setDismissed(true)} />
}
