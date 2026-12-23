import type { WorkoutResult } from '@/lib/workout/finder'
import type { Profile } from '@/lib/workout/profile'
import { AppBar, ScreenContent } from '@ld/mobile-ui'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { findWorkouts } from '@/lib/workout/finder'
import { equipmentLabel } from '@/lib/workout/measures'
import { defaultProfile, FOCUS, focusLabel, goalLabel, GOALS, KIT, kitLabel, levelLabel, LEVELS, MINUTES } from '@/lib/workout/profile'
import { gramsText, parseLoad, rangeText } from '@/lib/workout/set-values'
import { daysLabel, draftFromLibrary } from '@/lib/workout/setup'

function Choice<T extends string | number>({ label, options, value, onChange, format }: { label: string, options: readonly T[], value: T, onChange: (v: T) => void, format: (v: T) => string }) {
  return (
    <fieldset className="mt-3">
      <legend className="measure">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {options.map(o => <button key={o} type="button" className={`btn btn-sm min-h-11 ${o === value ? 'btn-neutral' : 'btn-outline'}`} aria-pressed={o === value} onClick={() => onChange(o)}>{format(o)}</button>)}
      </div>
    </fieldset>
  )
}

function dayDraft(w: WorkoutResult) {
  return { name: w.name, slots: w.slots.map(({ swappedFrom: _from, missing: _missing, ...slot }) => slot) }
}

/** A few answers to a usable workout. Answers stay on this device; changing them never touches history. */
export function FinderPage() {
  const { library, workout, commit, saving, stale, latest } = useWorkout()
  const navigate = useNavigate()
  const [answers, setAnswers] = useState<Profile>(library.profile ?? defaultProfile)
  const [bodyweight, setBodyweight] = useState(() => answers.bodyweightGrams === null ? '' : gramsText(answers.bodyweightGrams))
  const [message, setMessage] = useState('')
  const busy = saving || stale
  const weightGrams = bodyweight.trim() ? parseLoad(bodyweight) : null
  const weightValid = !bodyweight.trim() || (weightGrams !== null && weightGrams >= 20_000 && weightGrams <= 400_000)
  const profile: Profile = { ...answers, bodyweightGrams: weightValid ? weightGrams : answers.bodyweightGrams }
  const saveKey = JSON.stringify(profile)
  const results = findWorkouts(library, profile)

  useEffect(() => {
    // Keep the answers for next time. Retries after any other save finishes, so a quick tap is never lost.
    if (!busy && saveKey !== JSON.stringify(library.profile))
      void commit({ kind: 'profile', profile: JSON.parse(saveKey) as Profile }, library.revision)
  }, [busy, saveKey, library.profile, library.revision, commit])

  const set = <K extends keyof Profile>(key: K) => (value: Profile[K]) => setAnswers(a => ({ ...a, [key]: value }))

  return (
    <>
      <AppBar title="Find a workout" onHome={() => navigate('/')} onBack={() => navigate(-1)} />
      <ScreenContent>
        <h1 className="headline">
          A few answers.
          {' '}
          <span>A workout to match.</span>
        </h1>
        <SaveError />
        <section className="drawing-frame border border-base-300 bg-base-100 p-4" aria-label="Your answers">
          <Choice label="Level" options={LEVELS} value={answers.level} onChange={set('level')} format={l => levelLabel[l]} />
          <Choice label="Goal" options={GOALS} value={answers.goal} onChange={set('goal')} format={g => goalLabel[g]} />
          <Choice label="Time" options={MINUTES} value={answers.minutes} onChange={set('minutes')} format={m => `${m} min`} />
          <Choice label="Equipment" options={KIT} value={answers.kit} onChange={set('kit')} format={k => kitLabel[k]} />
          <Choice label="Focus" options={FOCUS} value={answers.focus} onChange={set('focus')} format={f => focusLabel[f]} />
          <div className="mt-3">
            <label className="measure block" htmlFor="finder-bodyweight">Bodyweight in kg (optional)</label>
            <div className="mt-1 flex gap-2">
              <input id="finder-bodyweight" className="input flex-1" inputMode="decimal" value={bodyweight} placeholder="Not needed" aria-invalid={!weightValid} onChange={e => setBodyweight(e.target.value)} />
              {bodyweight && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setBodyweight('')
                    setAnswers(a => ({ ...a, bodyweightGrams: null }))
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <p className={`mt-1 text-sm ${weightValid ? '' : 'text-error'}`}>{weightValid ? 'Kept on this phone only. Not used for weights yet.' : 'Enter a bodyweight from 20 to 400 kg, or clear it.'}</p>
          </div>
        </section>

        <h2 className="measure mt-6" aria-live="polite">{`${results.workouts.length} ${results.workouts.length === 1 ? 'workout' : 'workouts'}`}</h2>
        {workout && (
          <p className="mt-2 border border-base-300 bg-base-100 p-3 text-sm">
            {'A workout is already in progress. '}
            <Link className="link" to="/workout">Resume it</Link>
            {' or finish it to start another.'}
          </p>
        )}
        {results.note && <p className="mt-2 border border-base-300 bg-accent/40 p-3 text-sm">{results.note}</p>}
        {message && <p role="status" className="mt-2 text-sm">{message}</p>}
        {results.workouts.map(w => (
          <article key={w.key} className="drawing-frame mt-3 border border-base-300 bg-base-100" aria-label={w.name}>
            <div className="title-strip measure">
              <span>{w.from}</span>
              <span>{`About ${w.minutes} min`}</span>
            </div>
            <div className="p-4">
              <h3 className="text-xl font-bold">{w.name}</h3>
              <p className="text-sm">{w.slots.map(s => `${s.exercise.name} ${s.sets} × ${rangeText(s, s.exercise)}`).join(' · ')}</p>
              <p className="measure mt-1">{`${[...new Set(w.slots.map(s => equipmentLabel[s.exercise.equipment]))].join(', ')}${w.trimmed ? ' · trimmed to fit' : ''}`}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy || !!workout}
                  onClick={async () => {
                    if (await commit({ kind: 'start-day', day: dayDraft(w) }, latest().library.revision))
                      navigate('/workout')
                  }}
                >
                  Start now
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={busy}
                  onClick={async () => {
                    if (await commit({ kind: 'save-draft', name: w.name, day: dayDraft(w) }, latest().library.revision))
                      setMessage(`${w.name} saved to your workouts on Today.`)
                  }}
                >
                  Save
                </button>
              </div>
            </div>
          </article>
        ))}
        {!results.workouts.length && <p className="mt-3">Nothing suits that kit yet. Try another equipment answer, or start an empty workout.</p>}

        <h2 className="measure mt-6">Programmes</h2>
        {results.programmes.map(({ programme, days }) => (
          <article key={programme.id} className="mt-3 border border-base-300 bg-base-100 p-4" aria-label={programme.name}>
            <h3 className="text-lg font-bold">{programme.name}</h3>
            <p className="text-sm">{programme.summary}</p>
            <p className="measure mt-1">{`${daysLabel(days)} · ${kitLabel[programme.kit]}`}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link className="btn btn-outline" to={`/library/${programme.id}`}>Start now</Link>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={async () => {
                  const draft = draftFromLibrary(programme, { daysPerWeek: days[0]!, kit: profile.kit, weekdays: [], startGrams: {} })
                  if (await commit({ kind: 'programme-create', draft }, latest().library.revision))
                    setMessage(`${programme.name} saved to Programmes.`)
                }}
              >
                Save
              </button>
            </div>
          </article>
        ))}
        {!results.programmes.length && <p className="mt-3">No programme suits that kit and level yet.</p>}
      </ScreenContent>
    </>
  )
}
