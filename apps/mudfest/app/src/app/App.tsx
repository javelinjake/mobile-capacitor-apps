import { hideSplashScreen, isNativePlatform, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { useNativeFeel } from '@ld/native/react'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useReducedEffects } from '@ld/react-utils'
import { ToastProvider } from '@ld/ui'
import { useEffect, useState } from 'react'
import { RouterProvider } from 'react-router'
import { isMockBuild } from '@/lib/build'
import { haptics } from '@/lib/feedback'
import { festival } from '@/lib/game/game'
import { prefs } from '@/lib/prefs'
import { router } from '@/routes/router'
import { appMeta } from '../../app.meta'

// Development, tests and the playtest build: `__mudfest` is the running game, for moving a day on (`.skip(seconds)`) and for
// reading what is on the field. A live build folds `isMockBuild` to false and drops it, and vite.config.ts fails the build if
// the name is left.
if (isMockBuild)
  Object.assign(globalThis, { __mudfest: festival })

export function App() {
  useReducedEffects(prefs.use().motion)
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off in Settings.
  useNativeFeel(haptics)

  useEffect(() => {
    void lockOrientation('portrait')
    void setStatusBarAppearance({ light: true, backgroundColor: appMeta.backgroundColor })
    void hideSplashScreen()
  }, [])

  return (
    <ToastProvider>
      {/* At once, not as a transition: the day is redrawn five times a second, and a menu must not wait for a quiet moment. */}
      <RouterProvider router={router} useTransitions={false} />
      <UpdatePrompt />
    </ToastProvider>
  )
}

/** A new version of the web app is ready. Saves before reloading into it. */
function UpdatePrompt() {
  const nativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const sw = useServiceWorker({ enabled: !nativeShell })
  const [dismissed, setDismissed] = useState(false)

  return (
    <ReloadPrompt
      needRefresh={sw.needRefresh && !dismissed}
      blocked={false}
      blockedReason=""
      onUpdate={() => void festival.pause().then(() => sw.update())}
      onDismiss={() => setDismissed(true)}
    />
  )
}
