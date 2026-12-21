import type { ReturnSummary as Summary } from '@ld/skirting-board-gp-core'
import { formatCompact } from '@ld/utils/number/format-number'
import { useEffect, useRef } from 'react'
import { formatDuration } from '@/lib/game/display'

/**
 * What the team did while the player was away. Already paid: the coins are in hand before this shows, and
 * one tap puts it away. Kept in the save until then, so an app closed before reading it shows it once more.
 */
export function ReturnSummary({ summary, onDismiss }: { summary: Summary, onDismiss: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    buttonRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section className="absolute inset-x-4 top-1/2 z-20 -translate-y-1/2" aria-labelledby="return-title" data-testid="return-summary">
      <div className="sb-panel flex flex-col gap-3 bg-base-100 p-4">
        <h2 id="return-title" className="text-2xl font-bold">Welcome back</h2>
        <p className="text-base-content/80">{`While you were away for ${formatDuration(summary.awayMs)}, the team kept racing.`}</p>
        <dl className="grid grid-cols-2 gap-2">
          <div className="border border-keyline/60 p-2">
            <dt className="text-xs text-base-content/70">Laps</dt>
            <dd className="sb-num text-xl">{`+${formatCompact(summary.laps)}`}</dd>
          </div>
          <div className="border border-keyline/60 p-2">
            <dt className="text-xs text-base-content/70">Coins</dt>
            <dd className="sb-num text-xl">{`+${formatCompact(summary.credits)}`}</dd>
          </div>
        </dl>
        <p className="text-sm text-base-content/70">Already added to your coins.</p>
        <button ref={buttonRef} type="button" className="btn btn-primary sb-clip" onClick={onDismiss}>Keep racing</button>
      </div>
    </section>
  )
}
