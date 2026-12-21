import type { Kit } from '@/lib/workout/profile'
import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useServerNow } from '@ld/react-utils'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { suggestStart } from '@/lib/workout/engine'
import { equipmentLabel } from '@/lib/workout/exercises'
import { libraryProgrammes, supportedDays } from '@/lib/workout/library-programmes'
import { defaultProfile, KIT, kitLabel, levelLabel } from '@/lib/workout/profile'
import { weekdayShort } from '@/lib/workout/programme'
import { displaySet, parseLoad } from '@/lib/workout/set-values'
import { daysLabel, draftFromLibrary, resolveDay, variantFor } from '@/lib/workout/setup'

function Choice<T extends string | number>({ label, options, value, onChange, format }: { label: string, options: readonly T[], value: T, onChange: (v: T) => void, format: (v: T) => string }) {
  return (
    <div role="group" aria-label={label} className="mt-2 flex flex-wrap gap-2">
      {options.map(o => <button key={o} type="button" className={`btn ${o === value ? 'btn-neutral' : 'btn-outline'}`} aria-pressed={o === value} onClick={() => onChange(o)}>{format(o)}</button>)}
    </div>
  )
}

/** Set-up: days a week, kit, known weights, weekdays, then a preview of week one. One page, top to bottom. */
export function LibraryDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { library, commit, saving, stale } = useWorkout()
  const now = useServerNow(undefined, 60_000)
  const programme = libraryProgrammes.find(p => p.id === id)
  const days = programme ? supportedDays(programme) : []
  const [daysPerWeek, setDaysPerWeek] = useState<number>(days[0] ?? 3)
  const [kit, setKit] = useState<Kit>(library.profile?.kit ?? defaultProfile.kit)
  const [weekdays, setWeekdays] = useState<number[]>([])
  const [known, setKnown] = useState<Record<string, string>>({})
  if (!programme)
    return <Navigate to="/library" replace />

  const variant = variantFor(programme, daysPerWeek)
  const week = variant.days.map(day => resolveDay(day, kit))
  const missing = week.flatMap(d => d.slots.filter(s => s.missing).map(s => s.exercise.name))
  const hasHistory = (exerciseId: string) => library.history.some(w => w.moves.some(m => m.exercise.id === exerciseId && m.sets.length))
  const loaded = [...new Map(week.flatMap(d => d.slots).filter(s => s.exercise.equipment !== 'bodyweight' && !hasHistory(s.exercise.id)).map(s => [s.exercise.id, s.exercise])).values()]
  const startGrams = Object.fromEntries(Object.entries(known).flatMap(([exerciseId, text]) => {
    const grams = parseLoad(text)
    return grams ? [[exerciseId, grams]] : []
  }))
  const badKnown = Object.values(known).some(text => text.trim() && !parseLoad(text))

  return (
    <>
      <AppBar title="Programme set-up" onHome={() => navigate('/')} onBack={() => navigate('/library')} />
      <ScreenContent>
        <h1 className="headline">
          {programme.name}
          .
          {' '}
          <span>Make it fit.</span>
        </h1>
        <p>{programme.summary}</p>
        <p className="measure mt-2">{`${programme.levels.map(l => levelLabel[l]).join(' · ')} · ${programme.weeks} weeks · by ${programme.author}`}</p>
        {!programme.reviewed && <p className="mt-2 border border-warning bg-base-100 p-3 text-sm">Draft programme. It has not yet been reviewed by a qualified coach. Train within your limits and stop if anything hurts.</p>}

        <section className="mt-5 border border-base-300 bg-base-100 p-4">
          <h2 className="font-bold">1. Days a week</h2>
          <Choice<number> label="Days a week" options={days} value={variant.daysPerWeek} onChange={setDaysPerWeek} format={d => `${d} days`} />
          <p className="measure mt-2">{daysLabel(days)}</p>
        </section>
        <section className="mt-4 border border-base-300 bg-base-100 p-4">
          <h2 className="font-bold">2. Your equipment</h2>
          <Choice label="Your equipment" options={KIT} value={kit} onChange={setKit} format={k => kitLabel[k]} />
          {missing.length > 0 && <p className="mt-2 text-sm text-error">{`No alternative for ${[...new Set(missing)].join(', ')} with ${kitLabel[kit].toLowerCase()}. Kept as written; swap or skip it on the day.`}</p>}
        </section>
        <section className="mt-4 border border-base-300 bg-base-100 p-4">
          <h2 className="font-bold">3. Weights you know (optional)</h2>
          <p className="text-sm">A weight you can lift for the top of the range. Leave it blank to start light and work up in week one.</p>
          {loaded.map(e => (
            <label key={e.id} className="mt-2 flex items-center justify-between gap-2">
              <span>{`${e.name}${e.equipment === 'dumbbells' ? ' (per hand)' : ''}`}</span>
              <input className="input w-28" inputMode="decimal" placeholder="kg" aria-label={`${e.name} known weight in kg`} value={known[e.id] ?? ''} onChange={ev => setKnown(k => ({ ...k, [e.id]: ev.target.value }))} />
            </label>
          ))}
          {!loaded.length && <p className="measure mt-2">Your history covers every loaded exercise.</p>}
          {badKnown && <p className="mt-2 text-sm text-error">Enter weights in kg, up to three decimal places.</p>}
        </section>
        <section className="mt-4 border border-base-300 bg-base-100 p-4">
          <h2 className="font-bold">4. Training days</h2>
          <div className="mt-2 grid grid-cols-7 gap-1" role="group" aria-label="Training days">
            {weekdayShort.map((label, day) => {
              const on = weekdays.includes(day)
              return <button key={label} type="button" className={`btn btn-sm px-0 ${on ? 'btn-neutral' : 'btn-outline'}`} aria-pressed={on} onClick={() => setWeekdays(w => on ? w.filter(d => d !== day) : [...w, day])}>{label}</button>
            })}
          </div>
          <p className="mt-2 text-sm">{weekdays.length && weekdays.length !== variant.daysPerWeek ? `You picked ${weekdays.length} days for a ${variant.daysPerWeek}-day programme. That is fine: days run in order whenever you train.` : 'A missed day waits for you; nothing is skipped.'}</p>
        </section>

        <h2 className="measure mt-6">Week one</h2>
        {week.map(day => (
          <section key={day.name} className="drawing-frame mt-3 border border-base-300 bg-base-100" aria-label={`Week one, ${day.name}`}>
            <div className="title-strip measure"><h3>{day.name}</h3></div>
            <ol>
              {day.slots.map((slot) => {
                const suggestion = suggestStart({ history: library.history, exercise: slot.exercise, range: slot, startGrams: startGrams[slot.exercise.id] ?? null, settings: library.settings, now })
                return (
                  <li key={`${day.name}-${slot.exercise.id}`} className="border-t border-dashed border-base-300 px-4 py-3 first:border-t-0">
                    <span className="measure block">{`${equipmentLabel[slot.exercise.equipment]} · ${slot.sets} × ${slot.repMin}–${slot.repMax}`}</span>
                    <strong>{slot.exercise.name}</strong>
                    {slot.swappedFrom && <span className="block text-sm">{`Swapped from ${slot.swappedFrom} for your kit`}</span>}
                    {slot.missing && <span className="block text-sm text-error">Needs kit you do not have</span>}
                    <span className="block text-sm">{`Start · ${displaySet(suggestion.values, slot.exercise.equipment)}`}</span>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <div className="w-full">
          <SaveError compact />
          <button
            type="button"
            className="btn btn-primary drawing-frame w-full"
            disabled={saving || stale || badKnown}
            onClick={async () => {
              const draft = draftFromLibrary(programme, { daysPerWeek: variant.daysPerWeek, kit, weekdays, startGrams })
              if (await commit({ kind: 'programme-create', draft, activate: true }, library.revision))
                navigate('/', { replace: true })
            }}
          >
            {`Start ${programme.name} →`}
          </button>
        </div>
      </ScreenFooter>
    </>
  )
}
