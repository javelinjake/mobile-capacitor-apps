import { AppBar, ScreenContent } from '@ld/mobile-ui'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { HowTo } from '@/components/GuideSheet'
import { RecordMark } from '@/components/RecordMark'
import { ExerciseChart } from '@/features/progress/ExerciseChart'
import { dateLabel } from '@/lib/dates'
import { exerciseProgress, trainedExercises } from '@/lib/workout/progress'
import { brokenRecords, personalBests, recordLabel, scoreText } from '@/lib/workout/records'
import { displaySet } from '@/lib/workout/set-values'

const FIRST_SHOWN = 10

export function ExerciseProgressPage() {
  const { exerciseId } = useParams()
  const { library } = useWorkout()
  const navigate = useNavigate()
  const { state, pathname } = useLocation() as { state: { from?: string } | null, pathname: string }
  const [all, setAll] = useState(false)
  // As it was last recorded, so a custom exercise that is long gone still opens.
  const exercise = trainedExercises(library.history).find(e => e.exercise.id === exerciseId)?.exercise
  if (!exercise)
    return <Navigate to="/progress" replace />
  const { kind, sessions } = exerciseProgress(library.history, exercise)
  const bests = personalBests(library.history, exercise)
  const top = bests.find(b => b.kind === kind)
  const newest = [...sessions].reverse()
  return (
    <>
      <AppBar title="Exercise progress" onHome={() => navigate('/')} onBack={() => navigate(state?.from ?? '/progress')} />
      <ScreenContent>
        <div className="headline-row">
          <h1 className="headline">
            {`${exercise.name}.`}
            {' '}
            <span>{top ? `${kind === 'estimate' ? 'Estimated max' : 'Best'} ${scoreText(kind, top.value)}.` : 'On record.'}</span>
          </h1>
          <HowTo exercise={exercise} />
        </div>
        <ExerciseChart exercise={exercise} kind={kind} sessions={sessions} />
        <section className="drawing-frame mt-5 border border-base-300 bg-base-100" aria-labelledby="records-heading">
          <div className="title-strip measure"><h2 id="records-heading">Records</h2></div>
          <ul>
            {bests.map((best) => {
              const set = sessions.find(s => s.workout.id === best.workoutId)?.sets.find(s => s.id === best.setId)
              return (
                <li key={best.kind} className="border-b border-dashed border-base-300 p-4 last:border-b-0">
                  <span className="measure">{recordLabel(best.kind, exercise)}</span>
                  <strong className="block text-2xl">{scoreText(best.kind, best.value)}</strong>
                  {set && <span className="text-sm">{`${displaySet(set.actual, exercise)} on ${dateLabel(best.at)}`}</span>}
                </li>
              )
            })}
          </ul>
        </section>
        <section className="drawing-frame mt-5 border border-base-300 bg-base-100" aria-labelledby="sessions-heading">
          <div className="title-strip measure">
            <h2 id="sessions-heading">Past sessions</h2>
            <span>{sessions.length}</span>
          </div>
          <ol>
            {(all ? newest : newest.slice(0, FIRST_SHOWN)).map(({ workout, at, sets, value }) => (
              <li key={workout.id} className="border-b border-dashed border-base-300 last:border-b-0">
                <Link className="block p-4" to={`/history/${workout.id}`} state={{ from: pathname }}>
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="measure">{dateLabel(at)}</span>
                    {brokenRecords(library.history, workout, exercise).length > 0 && <RecordMark />}
                  </span>
                  <strong className="block tabular-nums">
                    {sets.map((s, i) => (
                      <span key={s.id}>
                        {i > 0 && ' · '}
                        <span className="whitespace-nowrap">{displaySet(s.actual, exercise)}</span>
                      </span>
                    ))}
                  </strong>
                  {kind === 'estimate' && value !== null && <span className="text-sm">{`Estimated max ${scoreText(kind, value)}`}</span>}
                </Link>
              </li>
            ))}
          </ol>
        </section>
        {!all && sessions.length > FIRST_SHOWN && <button type="button" className="btn btn-outline mt-4 w-full bg-base-100" onClick={() => setAll(true)}>{`Show all ${sessions.length}`}</button>}
      </ScreenContent>
    </>
  )
}
