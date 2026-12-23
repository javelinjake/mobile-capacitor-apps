import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { Link, Navigate, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { RestPanel } from '@/features/workout/RestPanel'
import { SaveError } from '@/features/workout/SaveError'
import { SetEditor } from '@/features/workout/SetEditor'
import { SetRows } from '@/features/workout/SetRows'
import { suggestNextSet } from '@/lib/workout/engine'
import { lastActual, previousLoadChange } from '@/lib/workout/library'
import { isLoaded } from '@/lib/workout/measures'
import { activeMove, nextSetNumber, setCount } from '@/lib/workout/model'
import { platePlan } from '@/lib/workout/plates'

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
  const done = move.sets.length + move.skipped
  const comparison = previousLoadChange(library, workout, move.exercise.id)
  const next = workout.moves.find(m => m.id !== move.id && !m.done)
  const nextLoad = next?.target?.loadGrams ?? (next ? lastActual(library, next.exercise.id)?.loadGrams : null)
  const reached = move.sets.length + move.skipped >= move.targetSets || move.done
  const busy = saving || stale
  return (
    <>
      <AppBar title={`Move ${workout.moves.indexOf(move) + 1} of ${workout.moves.length}`} onHome={() => navigate('/')} end={<Link className="btn btn-outline bg-base-100" to="/plan">Plan</Link>} />
      {pending
        ? <SetEditor key={pending} move={move} number={nextSetNumber(move)} initial={initial} suggestion={suggestion} onSave={(actual, effort) => commit({ kind: 'log', moveId: move.id, setId: pending, actual, effort, suggested: move.prescription ? suggestion?.values ?? null : null }, library.revision)} />
        : (
            <>
              <ScreenContent>
                <h2 className="headline">
                  {reached ? `${move.exercise.name} done.` : `Set ${done} ${move.lastSkipped ? 'skipped' : 'logged'}.`}
                  {' '}
                  <span>{reached ? next ? `${next.exercise.name} is next.` : 'Ready for another move?' : move.lastSkipped ? `Set ${done + 1} is next.` : 'Take a breather.'}</span>
                </h2>
                {workout.rest && <RestPanel rest={workout.rest} />}
                <section className="drawing-frame border border-base-300 bg-base-100">
                  <div className="title-strip measure completed-strip">
                    <h3>{move.exercise.name}</h3>
                    <span>{`${move.sets.length} logged${move.skipped ? ` · ${move.skipped} skipped` : ''} · ${move.targetSets} planned`}</span>
                  </div>
                  <SetRows move={move} editable />
                  {reached && comparison !== null && (
                    <div className="p-4 border-t border-dashed flex items-center justify-between">
                      <span className="measure">Against last time · peak load</span>
                      <strong>{comparison === 0 ? 'Same load' : `${comparison > 0 ? 'Up' : 'Down'} ${Math.abs(comparison)} kg`}</strong>
                    </div>
                  )}
                  <div className="p-4 measure" role="status">
                    {`${setCount(workout)} ${setCount(workout) === 1 ? 'set' : 'sets'} saved on this device`}
                  </div>
                </section>
                {next && (
                  <section className="mt-5 drawing-frame border border-base-300 bg-base-100">
                    <div className="title-strip measure">Next</div>
                    <div className="p-4">
                      <h3 className="text-xl font-bold">{next.exercise.name}</h3>
                      <p className="measure">{`${next.targetSets} ${next.targetSets === 1 ? 'set' : 'sets'}`}</p>
                      {next.exercise.equipment === 'barbell' && isLoaded(next.exercise) && nextLoad != null && (() => {
                        const plan = platePlan(nextLoad, library.settings)
                        return <p className="mt-2">{plan.exact ? `Use the ${library.settings.bar / 1000} kg bar${plan.plates.length ? `. Add ${plan.plates.map(p => p / 1000).join(' + ')} kg each side.` : ' without plates.'}` : 'Check available plates for your next load.'}</p>
                      })()}
                    </div>
                  </section>
                )}
                <div className="mt-5 grid gap-2">
                  {reached && <button type="button" className="btn btn-outline bg-base-100" disabled={busy} onClick={() => void commit({ kind: 'next', moveId: move.id }, library.revision)}>Extra set</button>}
                  {!reached && <button type="button" className="btn btn-outline bg-base-100" disabled={busy} onClick={() => void commit({ kind: 'done', moveId: move.id }, library.revision)}>Finish exercise</button>}
                  <Link className="btn btn-outline bg-base-100" to="/exercises">Add exercise →</Link>
                  {(!reached || next) && setCount(workout) > 0 && <Link className="btn btn-outline bg-base-100" to="/finish">Finish workout</Link>}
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
                      if (!reached)
                        await commit({ kind: 'next', moveId: move.id }, library.revision)
                      else if (next)
                        await commit({ kind: 'activate', moveId: next.id }, library.revision)
                      else
                        navigate(setCount(workout) ? '/finish' : '/exercises')
                    }}
                  >
                    {saving ? 'Saving…' : !reached ? 'Next set' : next ? `Start ${next.exercise.name}` : setCount(workout) ? 'Finish workout' : 'Add next exercise'}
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
