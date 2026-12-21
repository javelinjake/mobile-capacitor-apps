import { useFormDirty } from '@ld/forms'
import { hideSplashScreen, isNativePlatform, setStatusBarAppearance } from '@ld/native'
import { useBackButton, useDeepLinks, useNativeFeel } from '@ld/native/react'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { ToastProvider } from '@ld/ui'
import { useEffect, useState } from 'react'
import { RouterProvider, useNavigate } from 'react-router'
import { haptics } from '../lib/feedback/haptics'
import { startPushRuntime } from '../lib/push/push-registration'
import { reportAppReady } from '../lib/updates/live-updates'
import { router } from '../routes/router'
import { useAuthStore } from '../stores/auth.store'
import { SessionScope } from './session-scope'

export function App() {
  const status = useAuthStore(state => state.status)

  useEffect(() => {
    void useAuthStore.getState().bootstrap()
  }, [])

  // Buttons sink when pressed and tick under the thumb.
  useNativeFeel(haptics)

  useEffect(() => {
    if (status !== 'bootstrapping') {
      void hideSplashScreen()
      // The first screen is up: a live update that got this far is kept.
      reportAppReady()
    }
  }, [status])

  return (
    <ToastProvider>
      <SessionScope>
        <RouterProvider router={router} />
      </SessionScope>
    </ToastProvider>
  )
}

export function NativeRuntime() {
  const navigate = useNavigate()

  useDeepLinks(path => navigate(path))
  useBackButton({ onBack: () => navigate(-1) })
  useEffect(() => startPushRuntime(path => navigate(path)), [navigate])

  useEffect(() => {
    // One dark theme: light status bar text on the page colour.
    void setStatusBarAppearance({ light: true, backgroundColor: '#0E0E0E' })
  }, [])

  return null
}

export function UpdatePrompt() {
  const nativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const sw = useServiceWorker({ enabled: !nativeShell })
  const dirty = useFormDirty()
  const [dismissed, setDismissed] = useState(false)

  return (
    <ReloadPrompt
      needRefresh={sw.needRefresh && !dismissed}
      blocked={dirty}
      blockedReason="Finish editing before reloading."
      onUpdate={() => {
        if (!dirty)
          void sw.update()
      }}
      onDismiss={() => setDismissed(true)}
    />
  )
}
