import type { Workout } from '@/lib/workout/model'
import { useWorkout } from '@/app/workout-context'
import { RecordMark } from '@/components/RecordMark'
import { recordLabel, scoreText, sessionRecords } from '@/lib/workout/records'

/** Records this session broke. Worked out from the sets, so correcting one below updates it at once. */
export function SessionRecords({ workout }: { workout: Workout }) {
  const { library } = useWorkout()
  const broken = sessionRecords(library.history, workout)
  if (!broken.length)
    return null
  return (
    <section className="drawing-frame mb-5 border border-base-300 bg-base-100" aria-label="New records">
      <ul>
        {broken.map(({ exercise, records }) => (
          <li key={exercise.id} className="border-b border-dashed border-base-300 p-4 last:border-b-0">
            <span className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-lg">{exercise.name}</strong>
              <RecordMark>New record</RecordMark>
            </span>
            {records.map(r => <span key={r.kind} className="block text-sm">{`${recordLabel(r.kind, exercise)} ${scoreText(r.kind, r.value)}, was ${scoreText(r.kind, r.previous)}`}</span>)}
          </li>
        ))}
      </ul>
    </section>
  )
}
