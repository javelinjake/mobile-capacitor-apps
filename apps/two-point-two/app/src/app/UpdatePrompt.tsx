import { isNativePlatform } from '@ld/native'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useState } from 'react'
import { useIsPlaying } from '@/lib/playing'

/** The web app has a new version ready. It waits for a stop that is going on to finish. */
export function UpdatePrompt() {
  const isNativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const worker = useServiceWorker({ enabled: !isNativeShell })
  const isPlaying = useIsPlaying()
  const [isDismissed, setDismissed] = useState(false)

  return (
    <ReloadPrompt
      needRefresh={worker.needRefresh && !isDismissed}
      blocked={isPlaying}
      blockedReason="Let this stop finish first."
      onUpdate={() => void worker.update()}
      onDismiss={() => setDismissed(true)}
    />
  )
}
