import type { Equipment, Exercise } from '@/lib/workout/exercises'
import { Combobox } from '@ld/forms'
import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { EQUIPMENT, equipmentLabel, exercises, searchExercises } from '@/lib/workout/exercises'

export function ExercisePickerPage() {
  const { workout, library, saving, stale, commit } = useWorkout()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [params] = useSearchParams()
  const queue = params.has('queue')
  const replaceId = params.get('replace') ?? undefined
  const [customName, setCustomName] = useState('')
  const [equipment, setEquipment] = useState<Equipment>('barbell')
  const [expanded, setExpanded] = useState(false)
  const recent = [...library.history, ...(workout ? [workout] : [])].flatMap(w => w.moves.map(m => m.exercise.id)).reverse()
  const catalogue = [...exercises, ...library.custom]
  const matches = searchExercises(query, catalogue).sort((a, b) => Number(library.favourites.includes(b.id)) - Number(library.favourites.includes(a.id)) || Number(recent.includes(b.id)) - Number(recent.includes(a.id)))
  const shown = query || expanded ? matches : matches.slice(0, 12)
  const busy = saving || stale

  async function choose(exercise: Exercise) {
    if (await commit({ kind: 'add', exercise, queue, replaceId }, library.revision))
      navigate(queue || replaceId ? '/plan' : '/workout', { replace: true })
  }

  return (
    <>
      <AppBar title="Choose exercise" onHome={() => navigate('/')} onBack={workout ? () => navigate('/workout') : undefined} />
      <ScreenContent>
        <h1 className="headline">
          First things first.
          {' '}
          <span>Pick a move.</span>
        </h1>
        <section aria-label="Exercises" className="drawing-frame border border-base-300 bg-base-100">
          <div className="title-strip measure">
            <h2>Exercises</h2>
            <span>
              {matches.length}
              {' '}
              found
            </span>
          </div>
          {matches.length
            ? (
                <ul>
                  {shown.map(exercise => (
                    <li key={exercise.id} className="flex items-center border-b border-dashed border-base-300 last:border-b-0">
                      <button type="button" disabled={busy} className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left disabled:opacity-50" onClick={() => void choose(exercise)}>
                        <span>
                          <span className="measure block">{equipmentLabel[exercise.equipment]}</span>
                          <strong className="text-lg">{exercise.name}</strong>
                        </span>
                        <span aria-hidden="true">→</span>
                      </button>
                      <button type="button" className="btn btn-ghost btn-square" disabled={busy} aria-label={`Favourite ${exercise.name}`} aria-pressed={library.favourites.includes(exercise.id)} onClick={() => void commit({ kind: 'favourite', exerciseId: exercise.id }, library.revision)}>{library.favourites.includes(exercise.id) ? '★' : '☆'}</button>
                    </li>
                  ))}
                </ul>
              )
            : <p className="p-4">No exercises match. Try a different name.</p>}
        </section>
        {!query && !expanded && matches.length > 12 && (
          <button type="button" className="btn btn-outline w-full mt-4" onClick={() => setExpanded(true)}>
            {`Show all ${matches.length}`}
          </button>
        )}
        <section className="mt-5 border border-base-300 bg-base-100 p-4">
          <h2 className="font-bold text-lg">Custom exercise</h2>
          <label className="measure block mt-3">
            Name
            <input className="input w-full mt-1" value={customName} maxLength={120} onChange={event => setCustomName(event.target.value)} />
          </label>
          <label className="measure block mt-3">
            Equipment
            <select className="select w-full mt-1" value={equipment} onChange={event => setEquipment(event.target.value as Equipment)}>{EQUIPMENT.map(e => <option key={e} value={e}>{equipmentLabel[e]}</option>)}</select>
          </label>
          <button type="button" className="btn btn-outline w-full mt-3" disabled={busy || !customName.trim() || catalogue.some(e => e.name.toLowerCase() === customName.trim().toLowerCase() && e.equipment === equipment)} onClick={() => void choose({ id: 'new-custom', name: customName, equipment, aliases: [] })}>Add custom exercise</button>
        </section>
        <SaveError />
      </ScreenContent>
      <ScreenFooter className="bg-base-200">
        <div className="w-full">
          {saving && <p role="status" className="mb-1 text-sm">Opening workout…</p>}
          <Combobox
            id="exercise-search"
            label="Search exercises"
            placeholder="Bench press, dumbbell…"
            query={query}
            onQueryChange={setQuery}
            options={matches.slice(0, 3).map(exercise => ({ id: exercise.id, label: exercise.name, hint: equipmentLabel[exercise.equipment] }))}
            onSelect={(option) => {
              const match = catalogue.find(exercise => exercise.id === option.id)
              if (match)
                void choose(match)
            }}
            placement="above"
            minChars={1}
            disabled={busy}
            inputClassName="min-h-12"
          />
        </div>
      </ScreenFooter>
    </>
  )
}
