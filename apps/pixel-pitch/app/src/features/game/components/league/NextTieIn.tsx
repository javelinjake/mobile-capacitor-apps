import { useQueryClient } from '@tanstack/react-query'
import { clockTime } from '../../lib/cup-ties'
import { gameKeys } from '../../queries/game.keys'
import { Countdown } from '../Countdown'

/**
 * When a cup's next tie comes back: a live countdown to the next cup day and its time on the phone's clock. At zero
 * it asks the server again, so the tie turns up without leaving the screen.
 */
export function NextTieIn({ at, now, className = '' }: { at: number, now: number, className?: string }) {
  const client = useQueryClient()
  return (
    <div className={`flex flex-col items-center gap-1 bg-base-100 p-3 text-center shadow-[inset_0_0_0_2px_var(--color-warning)] ${className}`} role="status" aria-label="Next tie">
      <span className="text-sm text-muted">No more ties today.</span>
      <span className="font-display text-lg">
        {'Next tie in '}
        <span className="text-warning"><Countdown to={at} now={now} onDone={() => void client.invalidateQueries({ queryKey: gameKeys.all })} /></span>
      </span>
      <span className="text-sm text-muted">{`Ties come back at ${clockTime(at)} every day.`}</span>
    </div>
  )
}
