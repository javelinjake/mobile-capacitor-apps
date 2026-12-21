import type { GameResponse } from '@ld/pixel-pitch-core'
import { useEffect, useRef, useState } from 'react'
import { useAlertPermission } from '@/hooks/use-alert-permission'
import { telemetry } from '@/lib/telemetry/telemetry'

const KEY = 'pp-alerts-prompt'
const DAY = 24 * 60 * 60_000
/** Asked again this long after Not now. */
const AGAIN_MS = 3 * DAY

function dismissedAt(): number {
  try {
    return Number(localStorage.getItem(KEY) ?? 0)
  }
  catch {
    return 0
  }
}

/**
 * Once the club has played its first league match, on a phone that has not been asked yet: would the player like to
 * know when results are in? Turn on alerts opens the phone's own question. Not now hides it for a few days. The
 * alerts were built to bring players back, and without this the phone was never asked, so none was ever shown.
 */
export function AlertsPrompt({ game }: { game: GameResponse }) {
  const [permission, ask] = useAlertPermission()
  const [hiddenAt, setHiddenAt] = useState(dismissedAt)
  const visible = permission === 'prompt' && game.club.state.league.fixtureNo >= 1 && Date.now() - hiddenAt >= AGAIN_MS
  const shown = useRef(false)
  const asked = useRef(false)
  useEffect(() => {
    if (visible && !shown.current) {
      shown.current = true
      telemetry.track('alerts_prompt_shown')
    }
  }, [visible])
  // The phone's answer arrives as the new permission, so it is recorded when that changes after asking.
  useEffect(() => {
    if (asked.current && (permission === 'granted' || permission === 'denied')) {
      asked.current = false
      telemetry.track('alerts_prompt_answered', { answer: permission })
    }
  }, [permission])
  if (!visible)
    return null

  const hide = () => {
    const now = Date.now()
    try {
      localStorage.setItem(KEY, String(now))
    }
    catch {
      // Not kept; it hides for this visit.
    }
    setHiddenAt(now)
    telemetry.track('alerts_prompt_answered', { answer: 'not_now' })
  }
  const turnOn = () => {
    asked.current = true
    void ask()
  }
  return (
    <section className="flex flex-col gap-2 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Turn on alerts">
      <span className="font-bold text-primary">Know when your results are in?</span>
      <span>Results, Big Chances, your streak and the evening kick-off. At most 3 a day, and never at night.</span>
      <div className="flex gap-2">
        <button type="button" className="btn btn-ghost min-h-11 flex-1" onClick={hide}>Not now</button>
        <button type="button" className="btn btn-primary min-h-11 flex-1" onClick={turnOn}>Turn on alerts</button>
      </div>
    </section>
  )
}
