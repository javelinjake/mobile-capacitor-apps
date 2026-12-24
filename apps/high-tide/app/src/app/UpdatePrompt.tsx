import { isNativePlatform } from '@ld/native'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useState } from 'react'
import { useIsPlaying } from '@/lib/playing'

/** The web app has a new version ready. A tide on its way in would be lost, so it waits until that is over. */
export function UpdatePrompt() {
  const isNativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const worker = useServiceWorker({ enabled: !isNativeShell })
  const isPlaying = useIsPlaying()
  const [isDismissed, setDismissed] = useState(false)

  return (
    <ReloadPrompt
      needRefresh={worker.needRefresh && !isDismissed}
      blocked={isPlaying}
      blockedReason="Let this tide finish first."
      onUpdate={() => void worker.update()}
      onDismiss={() => setDismissed(true)}
    />
  )
}
