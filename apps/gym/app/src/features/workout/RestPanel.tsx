import type { Workout } from '@/lib/workout/model'
import { useServerNow } from '@ld/react-utils'
import { Countdown } from '@ld/ui'
import { useWorkout } from '@/app/workout-context'
import { RestAlertOffer } from '@/features/workout/RestAlertOffer'
import { useDeadlineBuzz } from '@/features/workout/use-deadline-buzz'

export function RestPanel({ rest }: { rest: NonNullable<Workout['rest']> }) {
  const { library, commit, saving, stale } = useWorkout()
  // Personal offline sessions have no server; the repository and this clock share device epoch time.
  // A tick from just before the rest was stored must not show more than the whole rest.
  const now = Math.max(useServerNow(), rest.startedAt)
  const total = Math.max(1, rest.deadline - rest.startedAt)
  const remaining = Math.max(0, rest.deadline - now)
  useDeadlineBuzz(remaining === 0, rest.alerted, 'rest-alert')
  return (
    <section className="drawing-frame border border-base-300 bg-base-100 mb-5">
      <div className="title-strip measure rest-strip">
        <span>Rest</span>
        <span>
          {Math.round(total / 1000)}
          {' '}
          s in all
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-end justify-between">
          <Countdown to={rest.deadline} now={now} format="short" className="text-7xl font-extrabold tracking-tighter" />
          <span className="measure">{remaining ? 'To go' : 'Ready'}</span>
        </div>
        <div className="mt-4 h-6 border bg-base-200" aria-hidden="true"><div className="h-full bg-neutral" style={{ width: `${Math.max(0, Math.min(100, (1 - remaining / total) * 100))}%` }} /></div>
        <div className="ruler mb-4" />
        <div className="grid grid-cols-2 gap-3">
          {[-15, 15].map(seconds => (
            <button key={seconds} type="button" className="btn btn-outline" disabled={saving || stale} onClick={() => void commit({ kind: 'rest-adjust', seconds }, library.revision)}>
              {seconds > 0 ? '+' : '−'}
              {' '}
              {Math.abs(seconds)}
              {' '}
              s
            </button>
          ))}
        </div>
      </div>
      <RestAlertOffer />
    </section>
  )
}
