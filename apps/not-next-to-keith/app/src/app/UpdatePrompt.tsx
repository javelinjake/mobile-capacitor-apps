import { isNativePlatform } from '@ld/native'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useState } from 'react'

/** The web app has a new version ready. The table is saved after every move, so reloading into it loses nothing. */
export function UpdatePrompt() {
  const isNativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const worker = useServiceWorker({ enabled: !isNativeShell })
  const [isDismissed, setDismissed] = useState(false)

  return (
    <ReloadPrompt
      needRefresh={worker.needRefresh && !isDismissed}
      blocked={false}
      blockedReason=""
      onUpdate={() => void worker.update()}
      onDismiss={() => setDismissed(true)}
    />
  )
}
