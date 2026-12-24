import type { Exercise } from '@/lib/workout/exercises'
import type { Equipment } from '@/lib/workout/measures'
import { FilterField } from '@ld/forms'
import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { GuideSheet } from '@/components/GuideSheet'
import { EquipmentChips } from '@/features/exercises/EquipmentChips'
import { exercises, searchExercises } from '@/lib/workout/exercises'
import { guideFor } from '@/lib/workout/guide'
import { equipmentLabel } from '@/lib/workout/measures'

const FIRST_SHOWN = 20

/** Every catalogue exercise to read about, with nothing here that starts or changes a workout. */
export function GuidePage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [kit, setKit] = useState<Equipment | null>(null)
  const [all, setAll] = useState(false)
  const [open, setOpen] = useState<Exercise | null>(null)
  const matches = searchExercises(query, kit ? exercises.filter(e => e.equipment === kit) : exercises)
  const shown = query || all ? matches : matches.slice(0, FIRST_SHOWN)
  const count = `${matches.length} found`
  return (
    <>
      <AppBar title="Exercise guide" onHome={() => navigate('/')} />
      <ScreenFooter className="order-last bg-base-200">
        <div className="w-full">
          <FilterField id="guide-search" label="Search the guide" placeholder="Bench press, dumbbell…" query={query} onQueryChange={setQuery} onSubmit={() => setOpen(matches[0] ?? null)} status={count} inputClassName="min-h-12" />
        </div>
      </ScreenFooter>
      <ScreenContent>
        <h1 className="headline">
          How it’s done.
          {' '}
          <span>In plain words.</span>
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
                  {shown.map(exercise => (
                    <li key={exercise.id} className="border-b border-dashed border-base-300 last:border-b-0">
                      <button type="button" className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left" onClick={() => setOpen(exercise)}>
                        <span>
                          <span className="measure block">{equipmentLabel[exercise.equipment]}</span>
                          <strong className="block text-lg">{exercise.name}</strong>
                          <span className="text-sm">{guideFor(exercise.id)?.muscles}</span>
                        </span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )
            : <p className="p-4">Nothing matches. Try a different name.</p>}
        </section>
        {shown.length < matches.length && <button type="button" className="btn btn-outline mt-4 w-full bg-base-100" onClick={() => setAll(true)}>{`Show all ${matches.length}`}</button>}
      </ScreenContent>
      <GuideSheet exercise={open} onClose={() => setOpen(null)} />
    </>
  )
}
