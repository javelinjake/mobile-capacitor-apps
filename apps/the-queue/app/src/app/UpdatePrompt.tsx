import { isNativePlatform } from '@ld/native'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useState } from 'react'
import { game } from '@/lib/game/game'

/** The browser version of the game has an update ready. It saves before it reloads. */
export function UpdatePrompt() {
  const isNativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const worker = useServiceWorker({ enabled: !isNativeShell })
  const [isDismissed, setDismissed] = useState(false)

  return (
    <ReloadPrompt
      needRefresh={worker.needRefresh && !isDismissed}
      blocked={false}
      blockedReason=""
      onUpdate={() => void game.pause().then(() => worker.update())}
      onDismiss={() => setDismissed(true)}
    />
  )
}
