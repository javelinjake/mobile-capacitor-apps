import { BottomTabBar, MobileShell, OfflineBanner } from '@ld/mobile-ui'
import { useEffect } from 'react'
import { Outlet } from 'react-router'
import { tabItems } from '../../config/client'
import { useConnectivity } from '../../hooks/use-connectivity'
import { sendTimeZone } from '../../lib/game/time-zone'
import { preloadTabScreens } from '../../routes/pages'
import { useAuthStore } from '../../stores/auth.store'

export function TabsLayout() {
  const { offline } = useConnectivity()
  const userId = useAuthStore(state => state.userId)
  useEffect(() => preloadTabScreens(), [])
  useEffect(() => sendTimeZone(userId), [userId])

  return (
    <MobileShell
      column
      background="bg-base-100"
      footer={(
        <>
          <OfflineBanner offline={offline} pendingCount={0} />
          <BottomTabBar items={tabItems} variant="bold" />
        </>
      )}
    >
      <Outlet />
    </MobileShell>
  )
}
