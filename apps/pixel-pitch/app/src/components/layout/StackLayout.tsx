import { MobileShell, OfflineBanner } from '@ld/mobile-ui'
import { use } from 'react'
import { Outlet, useNavigate } from 'react-router'
import { useConnectivity } from '@/hooks/use-connectivity'
import { useRouteHandle } from '@/hooks/use-route-handle'
import { isPlaytestBuild } from '@/lib/platform/mock-storage'
import { ScreenHeader } from './GameChrome'
import { StackHeaderEnd } from './stack-header'

export function StackLayout() {
  const title = useRouteHandle('title') ?? 'Back'
  const navigate = useNavigate()
  const { offline } = useConnectivity()
  // A route can name where its back button goes (an arcade game goes back to the arcade, not to the last screen).
  const backTo = useRouteHandle('backTo')
  const end = use(StackHeaderEnd)

  return (
    <MobileShell column keepPlace footer={<OfflineBanner offline={offline && !isPlaytestBuild} pendingCount={0} />}>
      <ScreenHeader
        title={title}
        onBack={() => (backTo ? navigate(backTo, { replace: true }) : navigate(-1))}
        backHint={backTo ? `nav:${backTo.split('?')[0]}` : undefined}
        end={end}
      />
      <Outlet />
    </MobileShell>
  )
}
