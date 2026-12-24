import { hideSplashScreen } from '@ld/native'
import { useAppState, useNativeFeel } from '@ld/native/react'
import { ToastProvider } from '@ld/ui'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { SessionScope } from '@/app/session-scope'
import { haptics } from '@/lib/feedback/haptics'
import { useComforts, useSettings } from '@/lib/settings'
import { setSoundAllowed, setSoundAway, wakeSound } from '@/lib/sounds/sounds'
import { reportAppReady } from '@/lib/updates/live-updates'
import { preloadDrive } from '@/routes/pages'
import { router } from '@/routes/router'
import { useAuthStore } from '@/stores/auth.store'

/** Sound waits for a press, because a phone will not let an app make a noise before one. */
function useSound() {
  const { hasSound } = useSettings()
  const { isActive } = useAppState()
  useEffect(() => setSoundAllowed(hasSound), [hasSound])
  useEffect(() => setSoundAway(!isActive), [isActive])
  useEffect(() => {
    window.addEventListener('pointerdown', wakeSound)
    window.addEventListener('keydown', wakeSound)
    return () => {
      window.removeEventListener('pointerdown', wakeSound)
      window.removeEventListener('keydown', wakeSound)
    }
  }, [])
}

export function App() {
  const status = useAuthStore(state => state.status)
  useComforts()
  useSound()
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off in Settings.
  useNativeFeel(haptics)

  useEffect(() => void useAuthStore.getState().bootstrap(), [])
  useEffect(() => preloadDrive(), [])
  useEffect(() => {
    if (status === 'bootstrapping')
      return
    void hideSplashScreen()
    // The first screen is up: a live update that got this far is kept.
    reportAppReady()
  }, [status])

  return (
    <ToastProvider placement="top-center">
      <SessionScope>
        <RouterProvider router={router} useTransitions={false} />
      </SessionScope>
    </ToastProvider>
  )
}
