import { MobileShell, OfflineBanner } from '@ld/mobile-ui'
import { Outlet } from 'react-router'
import { useConnectivity } from '../../hooks/use-connectivity'

/** Screens on top of the tabs (playing, a league, the reveal): each draws its own header with a way back. */
export function StackLayout() {
  const { offline } = useConnectivity()
  return (
    <MobileShell column background="bg-base-100" footer={<OfflineBanner offline={offline} pendingCount={0} />}>
      <Outlet />
    </MobileShell>
  )
}
