import { MobileShell, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { isNativePlatform } from '@ld/native'
import { useBackButton } from '@ld/native/react'
import { ReloadPrompt, useServiceWorker } from '@ld/pwa'
import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { usePhone } from '@/app/use-phone'
import { useWorkout } from '@/app/workout-context'

export function GymShell() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { status, error, reload, saving, library } = useWorkout()
  const updates = useServiceWorker({ enabled: !isNativePlatform() })
  const [dismissed, setDismissed] = useState(false)
  const canReload = status === 'ready' && !saving && (pathname === '/' || pathname === '/settings')
  useBackButton({ onBack: () => navigate(-1) })
  usePhone(status === 'ready' ? library : null, navigate)

  return (
    <MobileShell column background="drawing-paper">
      {status === 'ready'
        ? <Outlet />
        : (
            <>
              <header className="plan-header"><span className="measure">Gym · On this device</span></header>
              <ScreenContent>
                <h1 className="headline">{status === 'loading' ? 'Opening your workout…' : 'Workout unavailable.'}</h1>
                {status === 'loading'
                  ? <span className="loading loading-spinner" role="status" aria-label="Opening workout" />
                  : <p role="alert">{error}</p>}
              </ScreenContent>
              {status === 'unavailable' && (
                <ScreenFooter className="plan-footer">
                  <button type="button" className="btn btn-primary w-full" onClick={() => void reload()}>Try again</button>
                </ScreenFooter>
              )}
            </>
          )}
      <ReloadPrompt
        needRefresh={updates.needRefresh && !dismissed && canReload}
        blocked={!canReload}
        onUpdate={() => {
          if (canReload)
            void updates.update()
        }}
        onDismiss={() => setDismissed(true)}
      />
    </MobileShell>
  )
}
