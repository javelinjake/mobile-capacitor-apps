import { AppBar, ScreenContent } from '@ld/mobile-ui'
import { useServerNow } from '@ld/react-utils'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { TrainingWeeks } from '@/features/progress/TrainingWeeks'
import { dayLabel } from '@/lib/dates'
import { trainedExercises, trainingWeeks } from '@/lib/workout/progress'

const WEEKS = 8
const FIRST_SHOWN = 8

export function ProgressPage() {
  const { library } = useWorkout()
  const navigate = useNavigate()
  const now = useServerNow(undefined, 60_000)
  const [all, setAll] = useState(false)
  const exercises = trainedExercises(library.history)
  const weeks = trainingWeeks(library.history, now, WEEKS)
  const sessions = weeks.reduce((n, w) => n + w.sessions.length, 0)
  return (
    <>
      <AppBar title="Progress" onHome={() => navigate('/')} />
      <ScreenContent>
        <h1 className="headline">
          Your progress.
          {' '}
          <span>{library.history.length ? `${sessions} ${sessions === 1 ? 'workout' : 'workouts'} in ${WEEKS} weeks.` : 'It starts with one workout.'}</span>
        </h1>
        {library.history.length
          ? (
              <>
                <TrainingWeeks weeks={weeks} />
                <section className="drawing-frame mt-5 border border-base-300 bg-base-100" aria-labelledby="exercises-heading">
                  <div className="title-strip measure">
                    <h2 id="exercises-heading">Exercises</h2>
                    <span>{exercises.length}</span>
                  </div>
                  <ul>
                    {(all ? exercises : exercises.slice(0, FIRST_SHOWN)).map(({ exercise, sessions, last }) => (
                      <li key={exercise.id} className="border-b border-dashed border-base-300 last:border-b-0">
                        <Link className="flex min-h-14 items-center justify-between gap-3 px-4 py-3" to={`/progress/${exercise.id}`}>
                          <span>
                            <strong className="block text-lg">{exercise.name}</strong>
                            <span className="measure">{`${sessions} ${sessions === 1 ? 'session' : 'sessions'} · last ${dayLabel(last)}`}</span>
                          </span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
                {!all && exercises.length > FIRST_SHOWN && <button type="button" className="btn btn-outline mt-4 w-full bg-base-100" onClick={() => setAll(true)}>{`Show all ${exercises.length}`}</button>}
              </>
            )
          : (
              <section className="drawing-frame border border-base-300 bg-base-100 p-5">
                <p>Finish a workout and this page shows your training days, the sets you did by movement, and a chart and records for each exercise.</p>
              </section>
            )}
      </ScreenContent>
    </>
  )
}
