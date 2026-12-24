import type { Workout } from '@/lib/workout/model'
import { formatNumber } from '@ld/utils/number/format-number'
import { timedSeconds, volume } from '@/lib/workout/library'
import { timeText } from '@/lib/workout/set-values'

/** Weight lifted and time held, each only when the session had some: "0 kg" says nothing about a plank. */
export function SessionTotals({ workout }: { workout: Workout }) {
  const kg = volume(workout)
  const seconds = timedSeconds(workout)
  if (!kg && !seconds)
    return null
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3 border-t p-4">
      {kg > 0 && (
        <div>
          <dt className="measure">External load lifted</dt>
          <dd className="text-3xl font-bold">{`${formatNumber(kg, { decimals: 1, trim: true })} kg`}</dd>
        </div>
      )}
      {seconds > 0 && (
        <div>
          <dt className="measure">Holds, carries and cardio</dt>
          <dd className="text-3xl font-bold">{timeText(seconds)}</dd>
        </div>
      )}
    </dl>
  )
}
