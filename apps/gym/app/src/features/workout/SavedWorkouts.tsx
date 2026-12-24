import type { SavedWorkout } from '@/lib/workout/library'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'

/** Workouts kept from past sessions, to start again. Only ever shown with no workout under way. */
export function SavedWorkouts() {
  const { library, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  const [remove, setRemove] = useState<SavedWorkout | null>(null)
  const busy = saving || stale
  return (
    <section className="drawing-frame mt-6 border border-base-300 bg-base-100" aria-labelledby="saved-heading">
      <div className="title-strip measure"><h2 id="saved-heading">Saved workouts</h2></div>
      <ul>
        {library.saved.map(t => (
          <li key={t.id} className="flex flex-wrap items-center justify-end gap-2 border-b border-dashed border-base-300 p-4 last:border-b-0">
            {/* On a narrow phone the buttons go under the name, rather than squeezing it to a word a line. */}
            <span className="min-w-0 grow basis-28">
              <strong className="block text-lg leading-tight wrap-anywhere">{t.name}</strong>
              <span className="measure">{`${t.moves.length} ${t.moves.length === 1 ? 'move' : 'moves'}`}</span>
            </span>
            <span className="flex items-center gap-2">
              <button type="button" className="btn btn-ghost min-h-11 px-2" aria-label={`Delete ${t.name}`} disabled={busy} onClick={() => setRemove(t)}>Delete</button>
              <button
                type="button"
                className="btn btn-outline min-h-11"
                aria-label={`Start ${t.name}`}
                disabled={busy}
                onClick={async () => {
                  if (await commit({ kind: 'repeat', templateId: t.id }, library.revision))
                    navigate('/workout')
                }}
              >
                Start
              </button>
            </span>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={remove !== null}
        title="Delete saved workout?"
        body="Sessions you have already done stay in History."
        confirmLabel="Delete"
        onCancel={() => setRemove(null)}
        onConfirm={async () => {
          if (remove)
            await commit({ kind: 'delete-template', templateId: remove.id }, library.revision)
          setRemove(null)
        }}
      />
    </section>
  )
}
