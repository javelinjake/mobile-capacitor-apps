import type { Library } from '@/lib/workout/library'
import { onNotificationTap } from '@ld/native/notifications'
import { useAppState, useKeepAwake } from '@ld/native/react'
import { useServerNow } from '@ld/react-utils'
import { useEffect, useRef } from 'react'
import { phoneAlerts } from '@/lib/alerts'
import { holdsScreen } from '@/lib/workout/alerts'

/** What the phone does for a workout beyond the page: alerts for when Gym is not on screen, and holding the screen on. */
export function usePhone(library: Library | null, open: (path: string) => void) {
  const { isActive, onResume } = useAppState()
  const now = useServerNow(undefined, 60_000)
  const latest = useRef({ library, open })
  latest.current = { library, open }

  useKeepAwake(library !== null && holdsScreen(library, now))

  useEffect(() => {
    if (library)
      phoneAlerts.update(library, isActive)
  }, [library, isActive])

  // Back from the phone's settings, where alerts may just have been allowed or blocked.
  useEffect(() => onResume(() => {
    if (latest.current.library)
      phoneAlerts.update(latest.current.library, true, true)
  }), [onResume])

  useEffect(() => onNotificationTap(type => latest.current.open(type === 'reminder' ? '/' : '/workout')), [])
}
