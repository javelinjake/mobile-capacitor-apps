import type { Exercise } from '@/lib/workout/exercises'
import type { Day, Programme, Slot } from '@/lib/workout/programme'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { suggestStart } from '@/lib/workout/engine'
import { equipmentLabel, exercises, findExercise, patternOf } from '@/lib/workout/exercises'
import { displaySet } from '@/lib/workout/set-values'

function RangeEditor({ programme, day, slot, locked }: { programme: Programme, day: Day, slot: Slot, locked: boolean }) {
  const { library, commit, saving, stale } = useWorkout()
  const [sets, setSets] = useState(String(slot.sets))
  const [low, setLow] = useState(String(slot.repMin))
  const [high, setHigh] = useState(String(slot.repMax))
  const valid = [sets, low, high].every(v => /^\d+$/.test(v)) && Number(sets) >= 1 && Number(sets) <= 20 && Number(low) >= 1 && Number(high) <= 100 && Number(low) <= Number(high)
  const changed = Number(sets) !== slot.sets || Number(low) !== slot.repMin || Number(high) !== slot.repMax
  if (locked)
    return null
  return (
    <details className="mt-2">
      <summary className="btn btn-ghost btn-sm">{`Sets and reps for ${slot.exercise.name}`}</summary>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <label className="measure">
          Sets
          <input className="input w-full" inputMode="numeric" value={sets} onChange={e => setSets(e.target.value)} />
        </label>
        <label className="measure">
          Reps from
          <input className="input w-full" inputMode="numeric" value={low} onChange={e => setLow(e.target.value)} />
        </label>
        <label className="measure">
          to
          <input className="input w-full" inputMode="numeric" value={high} onChange={e => setHigh(e.target.value)} />
        </label>
      </div>
      {!valid && <p className="mt-1 text-sm text-error">Sets from 1 to 20 and a rep range from low to high.</p>}
      <button type="button" className="btn btn-outline btn-sm mt-2" disabled={saving || stale || !valid || !changed} onClick={() => void commit({ kind: 'programme-slot-update', programmeId: programme.id, dayId: day.id, slotId: slot.id, sets: Number(sets), repMin: Number(low), repMax: Number(high) }, library.revision)}>Save sets and reps</button>
    </details>
  )
}

/** Allowed swaps first; a personal programme may also swap within the same movement pattern. */
function swapOptions(programme: Programme, slot: Slot, custom: Exercise[]) {
  const allowed = slot.swaps.map(id => findExercise(id, custom)).filter(e => e !== undefined)
  if (programme.origin === 'library')
    return allowed
  const pattern = patternOf(slot.exercise.name)
  const same = [...exercises, ...custom].filter(e => e.id !== slot.exercise.id && !slot.swaps.includes(e.id) && patternOf(e.name) === pattern)
  return [...allowed, ...same]
}

export function DayEditor({ programme, day, index, now }: { programme: Programme, day: Day, index: number, now: number }) {
  const { library, commit, saving, stale } = useWorkout()
  const [name, setName] = useState(day.name)
  const [remove, setRemove] = useState<{ kind: 'day' } | { kind: 'slot', slot: Slot } | null>(null)
  const busy = saving || stale
  const locked = programme.origin === 'library'
  const base = { programmeId: programme.id, dayId: day.id }

  return (
    <section className="drawing-frame mt-5 border border-base-300 bg-base-100" aria-label={day.name}>
      <div className="title-strip measure">
        <h3>{`Day ${index + 1}`}</h3>
        <span>{`${day.slots.length} ${day.slots.length === 1 ? 'move' : 'moves'}`}</span>
      </div>
      <div className="p-4">
        {locked
          ? <h3 className="text-xl font-bold">{day.name}</h3>
          : (
              <form
                className="flex items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  void commit({ kind: 'programme-day-rename', ...base, name }, library.revision)
                }}
              >
                <label className="measure min-w-0 flex-1">
                  Day name
                  <input className="input w-full text-lg font-bold" value={name} maxLength={60} onChange={e => setName(e.target.value)} />
                </label>
                <button type="submit" className="btn btn-outline" disabled={busy || !name.trim() || name === day.name}>Rename</button>
              </form>
            )}
        {!locked && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline btn-sm" aria-label={`Move ${day.name} up`} disabled={busy || index === 0} onClick={() => void commit({ kind: 'programme-day-move', ...base, delta: -1 }, library.revision)}>↑</button>
            <button type="button" className="btn btn-outline btn-sm" aria-label={`Move ${day.name} down`} disabled={busy || index === programme.days.length - 1} onClick={() => void commit({ kind: 'programme-day-move', ...base, delta: 1 }, library.revision)}>↓</button>
            {programme.days.length > 1 && <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => setRemove({ kind: 'day' })}>Remove day</button>}
          </div>
        )}
      </div>
      <ol>
        {day.slots.map((slot, i) => {
          const suggestion = suggestStart({ history: library.history, exercise: slot.exercise, range: slot, startGrams: slot.startGrams, settings: library.settings, now })
          const options = swapOptions(programme, slot, library.custom)
          return (
            <li key={slot.id} className="border-t border-dashed border-base-300 p-4">
              <div className="measure">{`${equipmentLabel[slot.exercise.equipment]} · ${slot.sets} × ${slot.repMin === slot.repMax ? slot.repMin : `${slot.repMin}–${slot.repMax}`}`}</div>
              <h4 className="text-lg font-bold">{slot.exercise.name}</h4>
              <p className="text-sm">
                <span className="measure">{`Next · ${displaySet(suggestion.values, slot.exercise.equipment)} · `}</span>
                {suggestion.reason}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {!locked && <button type="button" className="btn btn-outline btn-sm" aria-label={`Move ${slot.exercise.name} up`} disabled={busy || i === 0} onClick={() => void commit({ kind: 'programme-slot-move', ...base, slotId: slot.id, delta: -1 }, library.revision)}>↑</button>}
                {!locked && <button type="button" className="btn btn-outline btn-sm" aria-label={`Move ${slot.exercise.name} down`} disabled={busy || i === day.slots.length - 1} onClick={() => void commit({ kind: 'programme-slot-move', ...base, slotId: slot.id, delta: 1 }, library.revision)}>↓</button>}
                {!locked && <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => setRemove({ kind: 'slot', slot })}>Remove</button>}
              </div>
              {options.length > 0 && (
                <label className="measure mt-3 block">
                  {`Swap ${slot.exercise.name}`}
                  <select className="select select-sm mt-1 w-full" value="" disabled={busy} onChange={e => e.target.value && void commit({ kind: 'programme-slot-swap', ...base, slotId: slot.id, exerciseId: e.target.value }, library.revision)}>
                    <option value="">Keep this exercise</option>
                    {options.map(o => <option key={o.id} value={o.id}>{`${o.name} · ${equipmentLabel[o.equipment]}`}</option>)}
                  </select>
                </label>
              )}
              <RangeEditor key={`${slot.sets}-${slot.repMin}-${slot.repMax}`} programme={programme} day={day} slot={slot} locked={locked} />
            </li>
          )
        })}
      </ol>
      {!day.slots.length && <p className="border-t border-dashed border-base-300 p-4">No moves yet. Pick exercises; each starts at 3 sets of 8–10.</p>}
      {!locked && (
        <div className="border-t border-dashed border-base-300 p-4">
          <Link className="btn btn-outline w-full" to={`/exercises?programme=${programme.id}&day=${day.id}`}>{`Add exercise to ${day.name}`}</Link>
        </div>
      )}
      <ConfirmDialog
        open={remove !== null}
        title={remove?.kind === 'day' ? `Remove ${day.name}?` : `Remove ${remove?.kind === 'slot' ? remove.slot.exercise.name : ''}?`}
        body="This changes the plan only. Finished workouts keep what you did."
        confirmLabel="Remove"
        onCancel={() => setRemove(null)}
        onConfirm={async () => {
          if (remove && await commit(remove.kind === 'day' ? { kind: 'programme-day-remove', ...base } : { kind: 'programme-slot-remove', ...base, slotId: remove.slot.id }, library.revision))
            setRemove(null)
        }}
      />
    </section>
  )
}
