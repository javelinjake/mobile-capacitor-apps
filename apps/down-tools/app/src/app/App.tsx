import type { DigState } from '@ld/down-tools-core'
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
import { game } from '@/lib/game/game'
import { atCourse } from '@/lib/game/playtest'
import { usePrefs } from '@/lib/prefs'
import { PALETTE } from '@/lib/scene/palette'
import { router } from '@/routes/router'

// Development, tests and the playtest build: a hook for moving time on (`__downToolsPlaytest.advance(ms)`), changing the
// state of the hole (`.change(dig => dig)`) and going to a layer of it (`.course(200)`). A live build folds `isMockBuild` to
// false and drops it, and vite.config.ts fails the build if the name is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __downToolsPlaytest: {
      advance: (ms: number) => game.advance(ms),
      change: (change: (dig: DigState) => DigState) => game.replace(change),
      course: (course: number) => game.replace(dig => atCourse(dig, course)),
    },
  })
}

export function App() {
  const prefs = usePrefs()
  useReducedEffects(prefs.motion)
  // Buttons sink when pressed and tick under the thumb, unless Vibration is off in Settings.
  useNativeFeel(haptics)

  useEffect(() => {
    void lockOrientation('portrait')
    void setStatusBarAppearance({ light: true, backgroundColor: PALETTE.background })
    void hideSplashScreen()
  }, [])

  return (
    <ToastProvider>
      {/* At once, not as a transition: React lets the taps and ticks, many a second, go first, and on a slow phone Settings
          would not open until the player stopped tapping. */}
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
      onUpdate={() => void game.pause().then(() => sw.update())}
      onDismiss={() => setDismissed(true)}
    />
  )
}
