import { hideSplashScreen, isNativePlatform, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { useBackButton, useNativeFeel } from '@ld/native/react'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useEffect, useState } from 'react'
import { session, useShown } from '@/game/game'
import { haptics } from '@/lib/feedback'
import { usePrefs } from '@/lib/prefs'
import { wakeSound } from '@/lib/sounds'
import { PlayPage } from '@/pages/PlayPage'

export function App() {
  const { wayUp } = usePrefs()
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off.
  useNativeFeel(haptics)
  // Android's Back closes what is open, one layer at a time. With nothing open the app goes away as usual.
  useBackButton({ onBack: session.goBack, onExit: session.goBack })

  useEffect(() => {
    void setStatusBarAppearance({ light: false })
    void hideSplashScreen()
  }, [])

  useEffect(() => {
    void lockOrientation(wayUp)
  }, [wayUp])

  useEffect(() => {
    const letGo = () => session.letGo()
    window.addEventListener('pointerup', wakeSound)
    window.addEventListener('keydown', wakeSound)
    window.addEventListener('blur', letGo)
    document.addEventListener('visibilitychange', letGo)
    return () => {
      window.removeEventListener('pointerup', wakeSound)
      window.removeEventListener('keydown', wakeSound)
      window.removeEventListener('blur', letGo)
      document.removeEventListener('visibilitychange', letGo)
    }
  }, [])

  return (
    <>
      <PlayPage />
      <UpdatePrompt />
    </>
  )
}

/** A new version of the web app is ready. The village is not kept yet, so it waits until you are out of the gate. */
function UpdatePrompt() {
  const { isOut } = useShown()
  const sw = useServiceWorker({ enabled: !isNativePlatform() && import.meta.env.VITE_BUILD_TARGET !== 'native' })
  const [isDismissed, setDismissed] = useState(false)
  return <ReloadPrompt needRefresh={sw.needRefresh && !isDismissed && isOut} blocked={false} onUpdate={() => void sw.update()} onDismiss={() => setDismissed(true)} />
}
