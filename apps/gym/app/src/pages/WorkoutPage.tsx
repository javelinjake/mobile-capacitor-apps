import type { ExerciseOccurrence, Workout } from '@/lib/workout/model'
import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { Link, Navigate, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { HowTo } from '@/components/GuideSheet'
import { LoggedMove } from '@/features/workout/LoggedMove'
import { NextMove } from '@/features/workout/NextMove'
import { RestPanel } from '@/features/workout/RestPanel'
import { SaveError } from '@/features/workout/SaveError'
import { SetEditor } from '@/features/workout/SetEditor'
import { suggestNextSet } from '@/lib/workout/engine'
import { blockOf } from '@/lib/workout/groups'
import { lastActual } from '@/lib/workout/library'
import { isLoaded } from '@/lib/workout/measures'
import { activeMove, nextSetNumber, reached, setCount } from '@/lib/workout/model'
import { brokenRecords } from '@/lib/workout/records'
import { nextUp } from '@/lib/workout/rounds'

/** Between sets: what just happened, and what the button below does next. */
function heading(workout: Workout, move: ExerciseOccurrence, record: boolean): [string, string] {
  const up = nextUp(workout)
  const block = blockOf(workout.moves, move)
  const breather = record ? 'A new record.' : 'Take a breather.'
  const count = move.sets.length + move.skipped
  if (up?.kind === 'move' && block.includes(up.move))
    return [move.done ? `${move.exercise.name} done.` : move.lastSkipped ? `Set ${count} skipped.` : `Round ${count} done.`, move.lastSkipped || move.done ? `${up.move.exercise.name} is next.` : breather]
  if (up?.kind === 'set')
    return [`Set ${count} ${move.lastSkipped ? 'skipped' : 'logged'}.`, move.lastSkipped ? `Set ${count + 1} is next.` : breather]
  return [`${block.length > 1 ? 'Superset' : move.exercise.name} done.`, up ? `${up.move.exercise.name} is next.` : 'Ready for another move?']
}

export function WorkoutPage() {
  const { workout, library, saving, stale, commit } = useWorkout()
  const navigate = useNavigate()
  if (!workout)
    return <Navigate to="/" replace />
  const move = activeMove(workout)
  const pending = move.pendingSetId
  const last = lastActual(library, move.exercise.id)
  // A planned move follows the weights engine (first set from the plan, later sets from what was actually lifted).
  const suggestion = move.sets.length
    ? suggestNextSet(move, library.settings)
    : move.prescription?.suggested ? { values: move.prescription.suggested, reason: move.prescription.reason } : null
  const target = move.target && isLoaded(move.exercise) ? { ...move.target, loadGrams: move.target.loadGrams ?? last?.loadGrams ?? null } : move.target
  const initial = suggestion?.values ?? (move.sets.length ? move.sets.at(-1)?.actual : target ?? last)
  const block = blockOf(workout.moves, move)
  const up = nextUp(workout)
  // The set just logged, or the last one of each move in a superset's round.
  const record = block.some(m => brokenRecords(library.history, workout, m.exercise).some(r => r.setId === m.sets.at(-1)?.id))
  const over = reached(move) || move.done
  const sets = setCount(workout)
  const busy = saving || stale
  const [title, then] = heading(workout, move, record)
  const action = !up ? sets ? 'Finish workout' : 'Add next exercise' : up.kind === 'set' ? 'Next set' : `${block.includes(up.move) ? 'Next:' : 'Start'} ${up.move.exercise.name}`
  return (
    <>
      <AppBar title={`Move ${workout.moves.indexOf(move) + 1} of ${workout.moves.length}`} onHome={() => navigate('/')} end={<Link className="btn btn-outline bg-base-100" to="/plan">Plan</Link>} />
      {pending
        ? <SetEditor key={pending} move={move} number={nextSetNumber(move)} initial={initial} suggestion={suggestion} onSave={(actual, effort) => commit({ kind: 'log', moveId: move.id, setId: pending, actual, effort, suggested: move.prescription ? suggestion?.values ?? null : null }, library.revision)} />
        : (
            <>
              <ScreenContent>
                <div className="headline-row">
                  <h2 className="headline">
                    {title}
                    {' '}
                    <span>{then}</span>
                  </h2>
                  {/* About what comes next: that is what there is time to read up on while resting. */}
                  {up && <HowTo exercise={up.move.exercise} />}
                </div>
                {workout.rest && <RestPanel rest={workout.rest} />}
                <div>{block.filter(m => m === move || m.sets.length || m.skipped).map(m => <LoggedMove key={m.id} workout={workout} move={m} />)}</div>
                <p className="mt-3 measure" role="status">{`${sets} ${sets === 1 ? 'set' : 'sets'} saved on this device`}</p>
                {up?.kind === 'move' && <NextMove move={up.move} />}
                <div className="mt-5 grid gap-2">
                  {over
                    ? <button type="button" className="btn btn-outline bg-base-100" disabled={busy} onClick={() => void commit({ kind: 'next', moveId: move.id }, library.revision)}>Extra set</button>
                    : <button type="button" className="btn btn-outline bg-base-100" disabled={busy} onClick={() => void commit({ kind: 'done', moveId: move.id }, library.revision)}>Finish exercise</button>}
                  <Link className="btn btn-outline bg-base-100" to="/exercises">Add exercise →</Link>
                  {up && sets > 0 && <Link className="btn btn-outline bg-base-100" to="/finish">Finish workout</Link>}
                </div>
              </ScreenContent>
              <ScreenFooter className="plan-footer">
                <div className="w-full">
                  <SaveError compact />
                  <button
                    type="button"
                    className="btn btn-primary drawing-frame w-full"
                    disabled={busy}
                    onClick={async () => {
                      if (up)
                        await commit({ kind: up.kind === 'set' ? 'next' : 'activate', moveId: up.move.id }, library.revision)
                      else
                        navigate(sets ? '/finish' : '/exercises')
                    }}
                  >
                    {saving ? 'Saving…' : action}
                    {' '}
                    →
                  </button>
                </div>
              </ScreenFooter>
            </>
          )}
    </>
  )
}
