import type { NotificationPermission } from '@ld/native/notifications'
import { isNativePlatform } from '@ld/native'
import { useCallback, useEffect, useState } from 'react'

/**
 * Whether the phone lets the game show alerts (`null` while checking, and always on the web), and a way to ask. The
 * phone asks the player only once; after a no, only the phone's own settings can turn them on.
 */
export function useAlertPermission(): [NotificationPermission | null, () => Promise<void>] {
  const [permission, setPermission] = useState<NotificationPermission | null>(null)
  useEffect(() => {
    if (!isNativePlatform())
      return
    let live = true
    void import('@ld/native/notifications').then(({ getNotificationPermission }) => getNotificationPermission()).then((value) => {
      if (live)
        setPermission(value)
    })
    return () => {
      live = false
    }
  }, [])
  const ask = useCallback(async () => {
    const { requestNotificationPermission } = await import('@ld/native/notifications')
    setPermission(await requestNotificationPermission())
  }, [])
  return [permission, ask]
}
