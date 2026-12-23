import { ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { Link, Navigate, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { FinishedCard } from '@/features/programmes/FinishedCard'
import { UpNextCard } from '@/features/programmes/UpNextCard'
import { SavedWorkouts } from '@/features/workout/SavedWorkouts'
import { SaveError } from '@/features/workout/SaveError'
import { SetRows } from '@/features/workout/SetRows'
import { welcome } from '@/lib/first-run'
import { groupLabel } from '@/lib/workout/groups'
import { equipmentLabel } from '@/lib/workout/measures'
import { activeMove, nextSetNumber, setCount } from '@/lib/workout/model'
import { isFinished, upNext } from '@/lib/workout/programme'

const PLACES = [
  { title: 'Plan', links: [['Programmes', '/programmes'], ['Library', '/library'], ['Find a workout', '/finder'], ['Exercise guide', '/guide']] },
  { title: 'Look back', links: [['Progress', '/progress'], ['History', '/history']] },
] as const

export function TodayPage() {
  const { workout, library, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  const count = workout ? setCount(workout) : 0
  const programme = library.programmes.find(p => p.id === library.activeProgrammeId)
  const next = !workout && programme ? upNext(programme) : null
  const finished = !workout && programme && isFinished(programme) ? programme : null
  const [welcomed] = welcome.useSeen()
  const startNext = next?.slots.length ? next : null
  // Only a phone with nothing saved is new: an existing record means the cards would be in the way.
  if (!welcomed && library.revision === 0)
    return <Navigate to="/welcome" replace />
  return (
    <>
      <header className="plan-header">
        <span className="measure">
          {`Today · ${workout ? 'In progress' : 'Ready when you are'}`}
        </span>
        <Link className="btn btn-outline bg-base-100" to="/settings">Settings</Link>
      </header>
      <ScreenContent>
        <h1 className="headline">
          {workout ? 'Pick up where you left off.' : finished ? 'That’s the lot.' : next ? 'Ready to train.' : 'Your workout.'}
          {' '}
          <span>{workout ? `${count} ${count === 1 ? 'set' : 'sets'} logged.` : finished ? `${finished.name} is finished.` : next ? `${next.name} is up next.` : 'Build it as you go.'}</span>
        </h1>
        {programme && next && <UpNextCard programme={programme} day={next} />}
        {finished && <FinishedCard programme={finished} />}
        {/* With a plan up next, the empty quick-log card would only repeat the Start empty workout button below. */}
        {(workout || (!next && !finished)) && (
          <section aria-label="Workout" className="drawing-frame border border-base-300 bg-base-100">
            <div className="measure title-strip">
              <h2>{workout ? 'Quick log' : 'Today'}</h2>
              <span>{workout ? 'In progress' : 'No plan yet'}</span>
            </div>
            {workout
              ? (
                  <ol>
                    {workout.moves.map((move, index) => (
                      <li key={move.id} className={`border-b border-dashed border-base-300 last:border-b-0 ${move.group ? 'superset' : ''}`}>
                        <div className="move">
                          <div className="measure">
                            {[`Move ${index + 1}`, equipmentLabel[move.exercise.equipment], groupLabel(workout.moves, move)].filter(Boolean).join(' · ')}
                          </div>
                          <h3>{move.exercise.name}</h3>
                          {move.id === activeMove(workout).id && move.pendingSetId && (
                            <p className="measure mt-2">
                              {`Set ${nextSetNumber(move)} ready`}
                            </p>
                          )}
                        </div>
                        <SetRows move={move} editable />
                      </li>
                    ))}
                  </ol>
                )
              : (
                  <div className="p-5">
                    <h3 className="text-xl font-bold">Start with one exercise.</h3>
                    <p className="mt-2 text-sm text-base-content/80">Choose a lift, log your reps and load, then add another set or move.</p>
                    <p className="measure mt-6 border-t border-dashed border-base-300 pt-3">Saved on this device</p>
                  </div>
                )}
          </section>
        )}
        <div className="mt-6 grid gap-3 empty:hidden">
          {workout && <Link className="btn btn-outline bg-base-100" to="/plan">Plan</Link>}
          {(startNext || finished) && <Link className="btn btn-outline bg-base-100" to="/exercises">Start empty workout</Link>}
        </div>
        {!workout && library.saved.length > 0 && <SavedWorkouts />}
        <nav aria-label="More" className="mt-6 grid gap-5">
          {PLACES.map(({ title, links }) => (
            <section key={title}>
              <h2 className="measure mb-2">{title}</h2>
              <div className="grid grid-cols-2 gap-2">
                {links.map(([label, to]) => <Link key={to} className="btn btn-outline bg-base-100 px-2" to={to}>{to === '/history' ? `${label} (${library.history.length})` : label}</Link>)}
              </div>
            </section>
          ))}
        </nav>
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <div className="w-full">
          <SaveError compact />
          {startNext && programme
            ? (
                <button
                  type="button"
                  className="btn btn-primary drawing-frame w-full"
                  disabled={saving || stale}
                  onClick={async () => {
                    if (await commit({ kind: 'programme-start', programmeId: programme.id, dayId: startNext.id }, library.revision))
                      navigate('/workout')
                  }}
                >
                  {`Start ${startNext.name}`}
                  <span aria-hidden="true">→</span>
                </button>
              )
            : finished
              ? <Link className="btn btn-primary drawing-frame w-full" to={`/programmes/${finished.id}/round-up`}>See your round-up →</Link>
              : (
                  <Link className="btn btn-primary drawing-frame w-full" to={workout ? '/workout' : '/exercises'}>
                    {workout ? 'Resume workout' : 'Start empty workout'}
                    <span aria-hidden="true">→</span>
                  </Link>
                )}
        </div>
      </ScreenFooter>
    </>
  )
}
