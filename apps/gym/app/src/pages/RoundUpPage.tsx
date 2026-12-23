import type { WorkoutCommand } from '@/lib/workout/commands'
import { AppBar, ScreenContent } from '@ld/mobile-ui'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { isFinished, roundsDone } from '@/lib/workout/programme'
import { recordLabel, scoreText } from '@/lib/workout/records'
import { roundUp } from '@/lib/workout/round-up'

/** The end of a programme: what it came to, then what next. Nothing is chosen until one of the four is pressed. */
export function RoundUpPage() {
  const { id } = useParams()
  const { library, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  const programme = library.programmes.find(p => p.id === id)
  if (!programme || !isFinished(programme))
    return <Navigate to={programme ? `/programmes/${programme.id}` : '/programmes'} replace />
  const { sessions, sets, minutes, changes } = roundUp(programme, library.history)
  const rounds = roundsDone(programme)
  const busy = saving || stale

  async function choose(command: WorkoutCommand, to: string) {
    if (await commit(command, library.revision))
      navigate(to, { replace: true })
  }

  return (
    <>
      <AppBar title="Round-up" onHome={() => navigate('/')} onBack={() => navigate(-1)} />
      <ScreenContent>
        <h1 className="headline">
          {`${programme.name} done.`}
          {' '}
          <span>{`${rounds} ${rounds === 1 ? 'round' : 'rounds'}.`}</span>
        </h1>
        <section className="drawing-frame border border-base-300 bg-base-100" aria-labelledby="came-to-heading">
          <div className="title-strip measure"><h2 id="came-to-heading">What it came to</h2></div>
          <dl className="grid grid-cols-3 gap-2 p-4">
            {([['Workouts', sessions], ['Sets', sets], ['Hours', Math.round(minutes / 6) / 10]] as const).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="measure">{label}</dt>
                <dd className="text-3xl font-extrabold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        {changes.length > 0 && (
          <section className="drawing-frame mt-5 border border-base-300 bg-base-100" aria-labelledby="changes-heading">
            <div className="title-strip measure">
              <h2 id="changes-heading">First to last</h2>
            </div>
            <ul>
              {changes.map(({ exercise, kind, from, to }) => (
                <li key={exercise.id} className="border-b border-dashed border-base-300 p-4 last:border-b-0">
                  <strong className="block">{exercise.name}</strong>
                  <span className="measure block">{recordLabel(kind, exercise)}</span>
                  <span className="tabular-nums">
                    {`${scoreText(kind, from)} to `}
                    <strong>{scoreText(kind, to)}</strong>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="mt-6" aria-labelledby="next-heading">
          <h2 id="next-heading" className="mb-3 text-xl font-bold">What next?</h2>
          <SaveError />
          <div className="grid gap-3">
            <button type="button" className="btn btn-primary h-auto py-3" disabled={busy} onClick={() => void choose({ kind: 'programme-again', programmeId: programme.id }, '/')}>{`Go round again, ${programme.weeks} more rounds`}</button>
            <Link className="btn btn-outline h-auto bg-base-100 py-3" to="/library">Choose another programme</Link>
            <button type="button" className="btn btn-outline h-auto bg-base-100 py-3" disabled={busy} onClick={() => void choose({ kind: 'programme-update', programmeId: programme.id, patch: { weeks: null } }, '/')}>Keep going with no end</button>
            <button type="button" className="btn btn-outline h-auto bg-base-100 py-3" disabled={busy} onClick={() => void choose({ kind: 'programme-put-away', programmeId: programme.id }, '/')}>Nothing for now</button>
          </div>
          <p className="mt-3 text-sm">Your weights carry on from your history whichever you pick. The programme stays in Programmes.</p>
        </section>
      </ScreenContent>
    </>
  )
}
