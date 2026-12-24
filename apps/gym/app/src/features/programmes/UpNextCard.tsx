import type { Day, Programme } from '@/lib/workout/programme'
import { useServerNow } from '@ld/react-utils'
import { Link, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { isLighterWeek, nextTrainingDay, roundLabel } from '@/lib/workout/programme'

/** The active programme's next unfinished day, with a shorter version and a way to do another day instead. */
export function UpNextCard({ programme, day }: { programme: Programme, day: Day }) {
  const { library, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  const now = useServerNow(undefined, 60_000)
  const when = nextTrainingDay(programme.weekdays, new Date(now).getDay())
  const sets = day.slots.reduce((n, s) => n + s.sets, 0)
  return (
    <section className="drawing-frame mb-5 border border-base-300 bg-base-100" aria-labelledby="up-next-heading">
      <div className="title-strip measure">
        <h2 id="up-next-heading">Up next</h2>
        <span>{when ? `Planned ${when}` : roundLabel(programme)}</span>
      </div>
      <div className="p-4">
        <p className="measure">{[programme.name, when && roundLabel(programme)].filter(Boolean).join(' · ')}</p>
        <h3 className="text-2xl font-bold">{day.name}</h3>
        <p className="text-sm">{`${day.slots.map(s => s.exercise.name).join(' · ')}`}</p>
        <p className="measure mt-1">{`${day.slots.length} ${day.slots.length === 1 ? 'move' : 'moves'} · ${sets} ${sets === 1 ? 'set' : 'sets'}${isLighterWeek(programme) ? ' · lighter week' : ''}`}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn btn-outline px-1"
            disabled={saving || stale || !day.slots.length}
            onClick={async () => {
              if (await commit({ kind: 'programme-start', programmeId: programme.id, dayId: day.id, short: true }, library.revision))
                navigate('/workout')
            }}
          >
            Shorter session
          </button>
          <Link className="btn btn-outline px-1" to={`/programmes/${programme.id}`}>Another day</Link>
        </div>
      </div>
    </section>
  )
}
