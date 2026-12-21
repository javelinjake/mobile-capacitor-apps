import { hideSplashScreen, isNativePlatform } from '@ld/native'
import { useBackButton, useDeepLinks, useNativeFeel } from '@ld/native/react'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { ToastProvider } from '@ld/ui'
import { useEffect, useState } from 'react'
import { RouterProvider, useMatches, useNavigate } from 'react-router'
import { APP_NAME } from '@/config/app.config'
import { haptics } from '@/lib/feedback/haptics'
import { reportAppReady } from '@/lib/updates/live-updates'
import { router } from '@/routes/router'
import { useRoomStore } from '@/stores/room.store'

export function App() {
  // Pressed buttons sink and every tap ticks, unless Vibration is off in Settings.
  useNativeFeel(haptics)
  useEffect(() => {
    void hideSplashScreen()
    // The first screen is up: a live update that got this far is kept.
    reportAppReady()
  }, [])

  return (
    <ToastProvider placement="top-center">
      <RouterProvider router={router} />
    </ToastProvider>
  )
}

/** Share links opened in the installed app, the Android back button, and the page title. */
export function NativeRuntime() {
  const navigate = useNavigate()
  const title = (useMatches().at(-1)?.handle as { title?: string } | undefined)?.title

  useDeepLinks(path => navigate(path))
  useBackButton({ onBack: () => navigate(-1) })

  useEffect(() => {
    document.title = title && title !== 'Home' ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])

  return null
}

export function UpdatePrompt() {
  const nativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const sw = useServiceWorker({ enabled: !nativeShell })
  const [dismissed, setDismissed] = useState(false)
  // Reloading mid-game would drop the player out for a moment. Offer the update between games.
  const inGame = useRoomStore(state => Boolean(state.room?.game))

  return (
    <ReloadPrompt
      needRefresh={sw.needRefresh && !dismissed}
      blocked={inGame}
      blockedReason="Finish this game first."
      onUpdate={() => {
        if (!inGame)
          void sw.update()
      }}
      onDismiss={() => setDismissed(true)}
    />
  )
}
