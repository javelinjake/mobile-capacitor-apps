import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import { Logo } from '@/components/Logo'
import { Screen, ScreenActions, ScreenBody } from '@/components/Screen'
import { startWords } from '@/lib/race/refusal'
import { useAuthStore } from '@/stores/auth.store'

/**
 * Nobody signs up. A phone with no account is given one at once, and goes straight to today's track. An account that has
 * gone missing is different: a new one would have none of your laps, so you are told first.
 */
export function RequireDriver() {
  const status = useAuthStore(state => state.status)
  const restoreFailed = useAuthStore(state => state.restoreFailed)
  if (status === 'authenticated')
    return <Outlet />
  return restoreFailed ? <CouldNotRestore /> : <StartHere />
}

function CouldNotRestore() {
  const { startAfresh, lookAgain } = useAuthStore.getState()
  const [isLooking, setLooking] = useState(false)
  return (
    <Screen>
      <ScreenBody className="justify-center gap-6">
        <Logo />
        <p role="alert" className="text-lg leading-snug">We can’t find this phone’s laps. If your signal’s poor, try again. If you start again, you’ll have a new name and no laps. A season you’ve bought can be restored.</p>
      </ScreenBody>
      <ScreenActions>
        <button
          type="button"
          className="btn btn-primary btn-go"
          disabled={isLooking}
          onClick={() => {
            setLooking(true)
            void lookAgain().finally(() => setLooking(false))
          }}
        >
          {isLooking ? 'Looking' : 'Try again'}
        </button>
        <button type="button" className="btn btn-words" onClick={() => void startAfresh()}>Start again on this phone</button>
      </ScreenActions>
    </Screen>
  )
}

/** One account at a time, even when React runs the effect twice or the screen comes back. */
let starting: Promise<void> | null = null
function startOnce() {
  starting ??= useAuthStore.getState().loginAsGuest().finally(() => {
    starting = null
  })
  return starting
}

function StartHere() {
  const [problem, setProblem] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isGone = false
    startOnce().catch((error: unknown) => {
      if (!isGone)
        setProblem(startWords(error))
    })
    return () => {
      isGone = true
    }
  }, [attempt])

  return (
    <Screen>
      <ScreenBody className="justify-center gap-6">
        <Logo />
        {problem
          ? <p role="alert" className="text-lg leading-snug">{problem}</p>
          : <p role="status" className="text-lg">Rolling out the tarmac</p>}
      </ScreenBody>
      {problem
        ? (
            <ScreenActions>
              <button
                type="button"
                className="btn btn-primary btn-go"
                onClick={() => {
                  setProblem('')
                  setAttempt(count => count + 1)
                }}
              >
                Try again
              </button>
            </ScreenActions>
          )
        : null}
    </Screen>
  )
}
