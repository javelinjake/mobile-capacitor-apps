import { Navigate, Outlet, useLocation } from 'react-router'
import { WelcomeChoices } from '@/components/layout/WelcomeChoices'
import { appConfig } from '@/config/app.config'
import { welcome } from '@/lib/feedback/welcome'
import { useAuthStore } from '@/stores/auth.store'

export function RequireAuth() {
  const status = useAuthStore(state => state.status)
  const location = useLocation()
  const [welcomed, markWelcomed] = welcome.useSeen()

  if (status !== 'authenticated')
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  // A new device's first choices come first, once.
  if (appConfig.welcome && !welcomed)
    return <WelcomeChoices onDone={markWelcomed} />

  return <Outlet />
}

/** Sign-in screens. A guest may still open them, to create an account or sign in and keep what they made. */
export function GuestOnly() {
  const status = useAuthStore(state => state.status)
  const isGuest = useAuthStore(state => state.user?.isAnonymous === true)

  if (status === 'authenticated' && !isGuest)
    return <Navigate to={appConfig.defaultRoute} replace />

  return <Outlet />
}
