import type { ReactNode } from 'react'
import type { IconTab } from './GameChrome'
import { MobileShell, OfflineBanner } from '@ld/mobile-ui'
import { useEffect } from 'react'
import { Outlet } from 'react-router'
import { useConnectivity } from '@/hooks/use-connectivity'
import { isPlaytestBuild } from '@/lib/platform/mock-storage'
import { preloadTabScreens } from '@/routes/pages'
import { IconTabBar } from './GameChrome'

/**
 * The screen around the tab screens: the header, the tab bar and the offline banner. The app says what goes in them,
 * and `above`, a strip just above the tab bar (a new player's next step).
 */
export function TabsLayout({ items, header, above }: { items: IconTab[], header: ReactNode, above?: ReactNode }) {
  const { offline } = useConnectivity()

  // Fetch the other tab screens while the browser is idle, so switching tabs does not wait on the network.
  useEffect(() => preloadTabScreens(), [])

  return (
    <MobileShell
      column
      keepPlace
      // The game's own tab bar pads itself by the bottom inset.
      insetBottom={false}
      footer={(
        <>
          <OfflineBanner offline={offline && !isPlaytestBuild} pendingCount={0} />
          {above}
          <IconTabBar items={items} />
        </>
      )}
    >
      {header}
      <Outlet />
    </MobileShell>
  )
}
