import { hideSplashScreen, isNativePlatform, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { useNativeFeel } from '@ld/native/react'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useReducedEffects } from '@ld/react-utils'
import { ToastProvider } from '@ld/ui'
import { useEffect, useState } from 'react'
import { RouterProvider } from 'react-router'
import { applyAudioPreferences, play, playMusic, setBackground, stopMusic, unlockAudio } from '@/lib/audio/sounds'
import { haptics } from '@/lib/feedback'
import { recoverJournal, requestDurableStorage } from '@/lib/storage/db'
import { router } from '@/routes/router'
import { usePrefs } from '@/stores/prefs.store'

export function App() {
  const prefs = usePrefs(state => state.prefs)
  useReducedEffects(prefs.reducedMotion ? 'on' : 'auto')
  // Buttons sink when pressed and tick under the thumb (Vibration switch in Settings). The drive controls opt out.
  useNativeFeel(haptics)
  useEffect(() => {
    document.documentElement.style.setProperty('--control-scale', String(prefs.controlScale))
  }, [prefs.controlScale])

  // Sound: separate music and effects volumes and one mute, applied whenever they change. Music plays in the menus and
  // stops while driving. Everything is made in memory, so it works with no network.
  useEffect(() => {
    applyAudioPreferences(prefs)
  }, [prefs])
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      unlockAudio()
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('.btn-go, .btn-nav, .hud-btn'))
        play('tap', 0.6)
    }
    const onVisibility = () => setBackground(document.hidden)
    window.addEventListener('pointerdown', onDown)
    document.addEventListener('visibilitychange', onVisibility)
    const stopWatching = router.subscribe((state) => {
      if (state.location.pathname.startsWith('/run/'))
        stopMusic()
      else
        playMusic()
    })
    return () => {
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('visibilitychange', onVisibility)
      stopWatching()
    }
  }, [])

  useEffect(() => {
    void lockOrientation('landscape')
    void setStatusBarAppearance({ light: true, backgroundColor: '#0b1f3a' })
    void hideSplashScreen()
    // Finish any result save a crash interrupted, ask for durable storage, and load the player's settings.
    void recoverJournal().catch(() => {})
    void requestDurableStorage()
    void usePrefs.getState().load()
  }, [])

  return (
    <ToastProvider>
      <RouterProvider router={router} />
      <UpdatePrompt />
    </ToastProvider>
  )
}

function UpdatePrompt() {
  const nativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const sw = useServiceWorker({ enabled: !nativeShell })
  const [dismissed, setDismissed] = useState(false)

  return (
    <ReloadPrompt
      needRefresh={sw.needRefresh && !dismissed}
      blocked={false}
      blockedReason=""
      onUpdate={() => void sw.update()}
      onDismiss={() => setDismissed(true)}
    />
  )
}
