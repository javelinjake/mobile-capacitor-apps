import type { Slot } from '@/lib/workout/programme'
import { useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { isTimed } from '@/lib/workout/measures'
import { validRange } from '@/lib/workout/model'

/** Whole numbers in the unit a person thinks in: reps, seconds for a hold or a carry, minutes for cardio. */
function unitOf(slot: Slot) {
  if (!isTimed(slot.exercise))
    return { name: 'Reps', size: 1 }
  // A range that is not whole minutes (typed in seconds, or swapped in) stays in seconds, so opening it changes nothing.
  return slot.exercise.equipment === 'cardio' && slot.min % 60 === 0 && slot.max % 60 === 0 ? { name: 'Minutes', size: 60 } : { name: 'Seconds', size: 1 }
}

export function RangeEditor({ programmeId, dayId, slot }: { programmeId: string, dayId: string, slot: Slot }) {
  const { library, commit, saving, stale } = useWorkout()
  const unit = unitOf(slot)
  const [sets, setSets] = useState(String(slot.sets))
  const [low, setLow] = useState(String(slot.min / unit.size))
  const [high, setHigh] = useState(String(slot.max / unit.size))
  const next = { sets: Number(sets), min: Number(low) * unit.size, max: Number(high) * unit.size }
  const valid = [sets, low, high].every(text => /^\d+$/.test(text)) && next.sets >= 1 && next.sets <= 20 && validRange(next, slot.exercise)
  const changed = next.sets !== slot.sets || next.min !== slot.min || next.max !== slot.max
  const what = `Sets and ${unit.name === 'Reps' ? 'reps' : 'time'}`
  return (
    <details className="mt-2">
      <summary className="btn btn-ghost btn-sm h-auto min-h-8 text-left">{`${what} for ${slot.exercise.name}`}</summary>
      <div className="mt-2 grid grid-cols-3 items-end gap-2">
        <label className="measure">
          Sets
          <input className="input w-full" inputMode="numeric" value={sets} onChange={e => setSets(e.target.value)} />
        </label>
        <label className="measure">
          {`${unit.name} from`}
          <input className="input w-full" inputMode="numeric" value={low} onChange={e => setLow(e.target.value)} />
        </label>
        <label className="measure">
          to
          <input className="input w-full" inputMode="numeric" value={high} onChange={e => setHigh(e.target.value)} />
        </label>
      </div>
      {!valid && <p className="mt-1 text-sm text-error">Sets from 1 to 20 and a range from low to high.</p>}
      <button type="button" className="btn btn-outline btn-sm mt-2" disabled={saving || stale || !valid || !changed} onClick={() => void commit({ kind: 'programme-slot-update', programmeId, dayId, slotId: slot.id, ...next }, library.revision)}>{`Save ${what.toLowerCase()}`}</button>
    </details>
  )
}
