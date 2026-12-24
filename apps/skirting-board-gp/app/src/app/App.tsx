import type { RoomId } from '@ld/skirting-board-gp-core'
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
import { atLastRace, atRoom } from '@/lib/game/playtest'
import { usePrefs } from '@/lib/prefs'
import { PALETTE } from '@/lib/race'
import { router } from '@/routes/router'

// Development, tests and the playtest build: a hook for moving time on (`__sbgpPlaytest.advance(ms)`), handing over
// coins (`.grant(coins)`), skipping to a room of the house the team is in (`.room('kitchen')`) and winning everything in
// it (`.house()`). A live build folds `isMockBuild` to false and drops it, and vite.config.ts fails the build if the name
// is left.
if (isMockBuild) {
  Object.assign(globalThis, {
    __sbgpPlaytest: {
      advance: (ms: number) => game.advance(ms),
      grant: (coins: number) => game.grant(coins),
      room: (room: RoomId) => game.replace(economy => atRoom(economy, room)),
      house: () => game.replace(atLastRace),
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
