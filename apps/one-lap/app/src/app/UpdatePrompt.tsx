import { isNativePlatform } from '@ld/native'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useState } from 'react'
import { useMatch } from 'react-router'

/** The web app has a new version ready. Reloading would lose a lap, so it waits until nobody is driving. */
export function UpdatePrompt() {
  const isNativeShell = isNativePlatform() || import.meta.env.VITE_BUILD_TARGET === 'native'
  const worker = useServiceWorker({ enabled: !isNativeShell })
  const isDriving = useMatch('/drive/:day') !== null
  const [isDismissed, setDismissed] = useState(false)

  return (
    <ReloadPrompt
      needRefresh={worker.needRefresh && !isDismissed && !isDriving}
      // Laps waiting to be sent are kept on the phone, so nothing is lost by reloading.
      blocked={false}
      onUpdate={() => void worker.update()}
      onDismiss={() => setDismissed(true)}
    />
  )
}
