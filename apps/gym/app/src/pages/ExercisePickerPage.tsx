import type { Equipment, Exercise } from '@/lib/workout/exercises'
import { FilterField } from '@ld/forms'
import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { EQUIPMENT, equipmentLabel, exercises, searchExercises } from '@/lib/workout/exercises'

/**
 * One list. The docked field filters the page itself (no suggestions over it), the first match is brought into view
 * whenever the query changes, and Enter picks it. The footer comes first in the document so search is early in the
 * focus order, while `order-last` keeps it drawn at the bottom, in thumb reach.
 */
export function ExercisePickerPage() {
  const { workout, library, saving, stale, commit } = useWorkout()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [params] = useSearchParams()
  const queue = params.has('queue')
  const replaceId = params.get('replace') ?? undefined
  const slot = params.get('programme') && params.get('day') ? { programmeId: params.get('programme')!, dayId: params.get('day')! } : null
  const back = slot ? `/programmes/${slot.programmeId}` : queue || replaceId ? '/plan' : workout ? '/workout' : '/'
  const [customName, setCustomName] = useState('')
  const [equipment, setEquipment] = useState<Equipment>('barbell')
  const [expanded, setExpanded] = useState(false)
  const firstMatch = useRef<HTMLLIElement>(null)
  const recent = [...library.history, ...(workout ? [workout] : [])].flatMap(w => w.moves.map(m => m.exercise.id)).reverse()
  const catalogue = [...exercises, ...library.custom]
  const matches = searchExercises(query, catalogue).sort((a, b) => Number(library.favourites.includes(b.id)) - Number(library.favourites.includes(a.id)) || Number(recent.includes(b.id)) - Number(recent.includes(a.id)))
  const shown = query || expanded ? matches : matches.slice(0, 12)
  const busy = saving || stale
  const count = `${matches.length} found`

  useEffect(() => {
    // The list may be scrolled far down (after Show all); the best match must not stay out of sight.
    firstMatch.current?.scrollIntoView?.({ block: 'nearest' })
  }, [query])

  async function choose(exercise: Exercise) {
    if (busy)
      return
    if (slot) {
      if (await commit({ kind: 'programme-slot-add', programmeId: slot.programmeId, dayId: slot.dayId, exercise }, library.revision))
        navigate(back, { replace: true })
      return
    }
    if (await commit({ kind: 'add', exercise, queue, replaceId }, library.revision))
      navigate(queue || replaceId ? '/plan' : '/workout', { replace: true })
  }

  return (
    <>
      <AppBar title={slot ? 'Add to day' : 'Choose exercise'} onHome={() => navigate('/')} onBack={back === '/' ? undefined : () => navigate(back)} />
      <ScreenFooter className="order-last bg-base-200">
        <div className="w-full">
          {saving && <p role="status" className="mb-1 text-sm">Saving…</p>}
          <SaveError compact />
          <FilterField
            id="exercise-search"
            label="Search exercises"
            placeholder="Bench press, dumbbell…"
            query={query}
            onQueryChange={setQuery}
            onSubmit={() => {
              if (matches[0])
                void choose(matches[0])
            }}
            status={count}
            disabled={busy}
            inputClassName="min-h-12"
          />
        </div>
      </ScreenFooter>
      <ScreenContent>
        <h1 className="headline">
          {slot ? 'Build the day.' : 'First things first.'}
          {' '}
          <span>Pick a move.</span>
        </h1>
        <section aria-label="Exercises" className="drawing-frame border border-base-300 bg-base-100">
          <div className="title-strip measure">
            <h2>Exercises</h2>
            <span aria-hidden="true">{count}</span>
          </div>
          {matches.length
            ? (
                <ul>
                  {shown.map((exercise, index) => (
                    <li key={exercise.id} ref={index === 0 ? firstMatch : undefined} className="flex items-center border-b border-dashed border-base-300 last:border-b-0">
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
            : <p className="p-4">No exercises match. Try a different name, or add it below.</p>}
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
      </ScreenContent>
    </>
  )
}
