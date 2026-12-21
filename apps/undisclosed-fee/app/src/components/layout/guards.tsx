import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { appConfig } from '@/config/app.config'
import { authMethods } from '@/config/auth.config'
import { useAuthStore } from '@/stores/auth.store'
import { formatError } from '@/utils/format-error'

/**
 * The game screens. Nobody has to sign up to play: with no session, this device gets its own guest account at once
 * and the player goes straight to today's five. Saving an account, for playing on other devices, is offered later.
 */
export function RequireAuth() {
  const status = useAuthStore(state => state.status)
  const restoreFailed = useAuthStore(state => state.restoreFailed)
  const location = useLocation()
  if (status === 'authenticated')
    return <Outlet />
  if (authMethods.anonymous)
    return restoreFailed ? <CouldNotRestore /> : <StartOnThisDevice />
  return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
}

/**
 * A session this phone had has ended (it expired, or the server no longer knew it). A new guest would have no results
 * and no leagues, so the player hears that first and chooses, rather than finding their game gone.
 */
function CouldNotRestore() {
  const startAfresh = useAuthStore(state => state.startAfresh)
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center gap-4 bg-base-100">
      <Logo className="mx-5" />
      <div className="flex w-full flex-col gap-3 px-5">
        <p role="alert" className="text-lg">We could not restore your game on this phone. If you saved an account, sign in to get your results and leagues back.</p>
        <Link className="btn btn-primary ld-display min-h-14 text-2xl" to="/login">Sign in</Link>
        <button type="button" className="btn btn-ghost ld-label min-h-11" onClick={() => void startAfresh()}>Start again on this phone</button>
      </div>
    </main>
  )
}

/** One guest account at a time, even when React runs the effect twice or the screen remounts. */
let starting: Promise<void> | null = null
function startOnce(loginAsGuest: () => Promise<void>) {
  starting ??= loginAsGuest().finally(() => {
    starting = null
  })
  return starting
}

function StartOnThisDevice() {
  const loginAsGuest = useAuthStore(state => state.loginAsGuest)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    startOnce(loginAsGuest).catch((reason) => {
      if (!cancelled)
        setError(formatError(reason))
    })
    return () => {
      cancelled = true
    }
  }, [loginAsGuest, attempt])

  return (
    <main className="flex min-h-dvh flex-col items-start justify-center gap-4 bg-base-100">
      <Logo className="mx-5" />
      {error
        ? (
            <div className="flex w-full flex-col gap-3 px-5">
              <p role="alert" className="text-lg">
                Could not open the window. Check your connection and try again.
                <span className="mt-1 block text-sm text-base-content/70">{error}</span>
              </p>
              <button
                type="button"
                className="btn btn-primary ld-display min-h-14 text-2xl"
                onClick={() => {
                  setError(null)
                  setAttempt(value => value + 1)
                }}
              >
                Try again
              </button>
              <Link className="btn btn-ghost ld-label min-h-11" to="/login">Sign in to your account</Link>
            </div>
          )
        : <p role="status" className="ld-label px-5 text-lg text-base-content/70">Opening the window…</p>}
    </main>
  )
}

/** Sign-in screens. A guest may still open them, to save an account or sign in to one and keep what they played. */
export function GuestOnly() {
  const status = useAuthStore(state => state.status)
  const isGuest = useAuthStore(state => state.user?.isAnonymous === true)
  if (status === 'authenticated' && !isGuest)
    return <Navigate to={appConfig.defaultRoute} replace />
  return <Outlet />
}
