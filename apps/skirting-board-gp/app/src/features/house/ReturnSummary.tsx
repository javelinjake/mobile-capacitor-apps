import type { ReturnSummary as Summary } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useEffect, useRef } from 'react'
import { formatDuration, GATE_LABEL } from '@/lib/game/display'

/**
 * What the team did while the player was away. Already paid: the credits are in the wallet before this shows, and
 * one tap puts it away. Kept in the save until then, so an app closed before reading it shows it once more.
 */
export function ReturnSummary({ summary, onDismiss }: { summary: Summary, onDismiss: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    buttonRef.current?.focus({ preventScroll: true })
  }, [])
  const opened = summary.gates.map(id => GATE_LABEL[id] ?? id)

  return (
    <section className="absolute inset-x-4 top-1/2 z-20 -translate-y-1/2" aria-labelledby="return-title" data-testid="return-summary">
      <div className="sb-panel flex flex-col gap-3 bg-base-100 p-4">
        <h2 id="return-title" className="text-2xl font-bold">Welcome back</h2>
        <p className="text-base-content/80">{`While you were away for ${formatDuration(summary.awayMs)}, the team kept racing.`}</p>
        <dl className="grid grid-cols-2 gap-2">
          <div className="border border-keyline/60 p-2">
            <dt className="text-xs text-base-content/70">Team laps</dt>
            <dd className="sb-num text-xl">{`+${formatNumber(summary.laps)}`}</dd>
          </div>
          <div className="border border-keyline/60 p-2">
            <dt className="text-xs text-base-content/70">Credits</dt>
            <dd className="sb-num text-xl">{`+${formatNumber(summary.credits)}`}</dd>
          </div>
        </dl>
        {opened.length > 0 ? <p>{`Opened: ${opened.join(', ')}.`}</p> : null}
        <p className="text-sm text-base-content/70">Already in your wallet.</p>
        <button ref={buttonRef} type="button" className="btn btn-primary sb-clip" onClick={onDismiss}>Keep racing</button>
      </div>
    </section>
  )
}
