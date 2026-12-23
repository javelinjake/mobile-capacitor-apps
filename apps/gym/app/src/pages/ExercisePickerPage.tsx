import type { Exercise } from '@/lib/workout/exercises'
import type { Equipment } from '@/lib/workout/measures'
import { FilterField } from '@ld/forms'
import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { GuideSheet } from '@/components/GuideSheet'
import { CustomExerciseForm } from '@/features/exercises/CustomExerciseForm'
import { EquipmentChips } from '@/features/exercises/EquipmentChips'
import { SaveError } from '@/features/workout/SaveError'
import { exercises, searchExercises } from '@/lib/workout/exercises'
import { guideFor } from '@/lib/workout/guide'
import { equipmentLabel } from '@/lib/workout/measures'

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
  const [kit, setKit] = useState<Equipment | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [guide, setGuide] = useState<Exercise | null>(null)
  const firstMatch = useRef<HTMLLIElement>(null)
  const recent = [...library.history, ...(workout ? [workout] : [])].flatMap(w => w.moves.map(m => m.exercise.id)).reverse()
  const catalogue = [...exercises, ...library.custom]
  const matches = searchExercises(query, kit ? catalogue.filter(e => e.equipment === kit) : catalogue).sort((a, b) => Number(library.favourites.includes(b.id)) - Number(library.favourites.includes(a.id)) || Number(recent.includes(b.id)) - Number(recent.includes(a.id)))
  const shown = query || kit || expanded ? matches : matches.slice(0, 12)
  const busy = saving || stale
  const count = `${matches.length} found`

  useEffect(() => {
    // The list may be scrolled far down (after Show all); the best match must not stay out of sight.
    firstMatch.current?.scrollIntoView?.({ block: 'nearest' })
  }, [query, kit])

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
        <EquipmentChips value={kit} onChange={setKit} />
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
                      </button>
                      {guideFor(exercise.id) && <button type="button" className="btn btn-ghost btn-square text-lg" aria-label={`How to do ${exercise.name}`} onClick={() => setGuide(exercise)}>?</button>}
                      <button type="button" className="btn btn-ghost btn-square" disabled={busy} aria-label={`Favourite ${exercise.name}`} aria-pressed={library.favourites.includes(exercise.id)} onClick={() => void commit({ kind: 'favourite', exerciseId: exercise.id }, library.revision)}>{library.favourites.includes(exercise.id) ? '★' : '☆'}</button>
                    </li>
                  ))}
                </ul>
              )
            : <p className="p-4">{kit ? `No ${equipmentLabel[kit].toLowerCase()} exercises match. Try All, or add it below.` : 'No exercises match. Try a different name, or add it below.'}</p>}
        </section>
        {!query && !kit && !expanded && matches.length > 12 && (
          <button type="button" className="btn btn-outline w-full mt-4" onClick={() => setExpanded(true)}>
            {`Show all ${matches.length}`}
          </button>
        )}
        <CustomExerciseForm query={query} busy={busy} taken={(name, equipment) => catalogue.some(e => e.name.toLowerCase() === name.toLowerCase() && e.equipment === equipment)} onAdd={exercise => void choose(exercise)} />
      </ScreenContent>
      <GuideSheet exercise={guide} onClose={() => setGuide(null)} />
    </>
  )
}
