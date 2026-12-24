import { useCountdown, useCountUp, useGameClock, useNow, useReducedEffects, useServerNow } from '@ld/react-utils'
import { formatClock, formatShort } from '@ld/ui'
import { useState } from 'react'
import { PackageSection, Sample } from '@/components/Showcase'

/** A pretend server whose clock is 90 seconds ahead of this device, as a phone with the wrong time would see it. */
function useFakeServerTime() {
  const [serverTime] = useState(() => Date.now() + 90_000)
  return serverTime
}

function GameClockDemo() {
  const clock = useGameClock()
  useNow(250)
  const [paused, setPaused] = useState(false)
  return (
    <div className="flex items-center gap-3">
      <span className="ld-display ld-tabular w-28 text-3xl">{formatShort(clock.now())}</span>
      <button
        type="button"
        className="btn btn-sm"
        onClick={() => {
          if (paused)
            clock.resume()
          else
            clock.pause()
          setPaused(!paused)
        }}
      >
        {paused ? 'Resume' : 'Pause'}
      </button>
      <span className="text-sm text-base-content/70">Also stops while this tab is hidden.</span>
    </div>
  )
}

function CountUpDemo() {
  const [coins, setCoins] = useState(1200)
  const shown = useCountUp(coins, { jump: useReducedEffects() })
  return (
    <div className="flex items-center gap-3">
      <span className="ld-display ld-tabular w-28 text-3xl" aria-label={`${coins} coins`}>{shown.toLocaleString('en-GB')}</span>
      <button type="button" className="btn btn-sm" onClick={() => setCoins(value => value + 750)}>Earn 750</button>
      <button type="button" className="btn btn-sm" onClick={() => setCoins(value => Math.max(0, value - 500))}>Spend 500</button>
    </div>
  )
}

export function UtilsSection() {
  const device = useNow()
  const server = useServerNow(useFakeServerTime())
  const [to] = useState(() => Date.now() + 2 * 60 * 1000)
  const { remainingMs, done } = useCountdown(to, server)

  return (
    <PackageSection id="react-utils" title="@ld/react-utils">
      <Sample name="useNow / useServerNow" note="One shared ticker. The server clock keeps the offset measured from its timestamp.">
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt>Device</dt>
          <dd className="ld-tabular">{new Date(device).toLocaleTimeString()}</dd>
          <dt>Server (+90s)</dt>
          <dd className="ld-tabular">{new Date(server).toLocaleTimeString()}</dd>
        </dl>
      </Sample>
      <Sample name="useCountdown">
        <p className="ld-tabular text-sm">
          {done ? 'Done' : `${formatClock(remainingMs)} left on the server's clock`}
        </p>
      </Sample>
      <Sample name="useCountUp" note="A balance counts up when it grows. Spending, the first render and reduced motion are at once.">
        <CountUpDemo />
      </Sample>
      <Sample name="createGameClock / useGameClock">
        <GameClockDemo />
      </Sample>
      <Sample name="useReducedEffects" note="Driven by the Reduce motion switch at the top: it sets the reduce-effects class on <html>." />
    </PackageSection>
  )
}
