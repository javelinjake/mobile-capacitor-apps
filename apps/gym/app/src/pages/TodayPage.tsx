import { ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { Link, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { FinishedCard } from '@/features/programmes/FinishedCard'
import { UpNextCard } from '@/features/programmes/UpNextCard'
import { SaveError } from '@/features/workout/SaveError'
import { SetRows } from '@/features/workout/SetRows'
import { groupLabel } from '@/lib/workout/groups'
import { equipmentLabel } from '@/lib/workout/measures'
import { activeMove, nextSetNumber, setCount } from '@/lib/workout/model'
import { isFinished, upNext } from '@/lib/workout/programme'

export function TodayPage() {
  const { workout, library, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  const count = workout ? setCount(workout) : 0
  const programme = library.programmes.find(p => p.id === library.activeProgrammeId)
  const next = !workout && programme ? upNext(programme) : null
  const finished = !workout && programme && isFinished(programme) ? programme : null
  const startNext = next?.slots.length ? next : null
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
        <div className="grid gap-3 mt-6">
          {workout && <Link className="btn btn-outline bg-base-100" to="/plan">Plan</Link>}
          {(startNext || finished) && <Link className="btn btn-outline bg-base-100" to="/exercises">Start empty workout</Link>}
          <div className="grid grid-cols-2 gap-3">
            <Link className="btn btn-outline bg-base-100" to="/programmes">Programmes</Link>
            <Link className="btn btn-outline bg-base-100" to="/library">Library</Link>
            <Link className="btn btn-outline bg-base-100" to="/finder">Find a workout</Link>
            <Link className="btn btn-outline bg-base-100" to="/guide">Exercise guide</Link>
            <Link className="btn btn-outline bg-base-100" to="/progress">Progress</Link>
            <Link className="btn btn-outline bg-base-100" to="/history">{`History (${library.history.length})`}</Link>
          </div>
          {!workout && library.saved.length > 0 && (
            <section className="drawing-frame border border-base-300 bg-base-100">
              <div className="title-strip measure">Saved workouts</div>
              {library.saved.map(t => (
                <div key={t.id} className="p-4 border-b border-dashed">
                  <h2 className="font-bold text-xl">{t.name}</h2>
                  <p className="measure">
                    {t.moves.length}
                    {' '}
                    moves
                  </p>
                  <button
                    type="button"
                    className="btn btn-outline w-full mt-2"
                    disabled={saving || stale}
                    onClick={async () => {
                      if (await commit({ kind: 'repeat', templateId: t.id }, library.revision))
                        navigate('/workout')
                    }}
                  >
                    {`Start ${t.name}`}
                  </button>
                </div>
              ))}
            </section>
          )}
        </div>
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
