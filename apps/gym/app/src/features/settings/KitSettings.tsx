import { useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { kitKey, kitOf } from '@/features/settings/kit'

const BARS = [5000, 10_000, 15_000, 20_000, 25_000]
/** How far apart the weights are, by what they are on. The engine only suggests a weight that exists. */
const STEPS = [
  { key: 'dumbbellStep', label: 'Dumbbell jumps per hand (kg)', options: [1000, 2000, 2500, 5000] },
  { key: 'machineStep', label: 'Machine stack jumps (kg)', options: [2500, 5000, 7000, 10_000] },
  { key: 'cableStep', label: 'Cable stack jumps (kg)', options: [1250, 2500, 5000] },
  { key: 'kettlebellStep', label: 'Kettlebell jumps (kg)', options: [2000, 4000, 8000] },
] as const

function KgOptions({ options, value }: { options: readonly number[], value: number }) {
  return [...new Set([...options, value])].sort((a, b) => a - b).map(g => <option key={g} value={g}>{`${g / 1000} kg`}</option>)
}

export function KitSettings() {
  const { library, commit, saving, stale } = useWorkout()
  const [numbers, setNumbers] = useState(() => kitOf(library.settings))
  const valid = Number.isInteger(numbers.restSeconds) && numbers.restSeconds >= 0 && numbers.restSeconds <= 3600 && numbers.plates.every(p => Number.isInteger(p.pairs) && p.pairs >= 0 && p.pairs <= 10)
  const changed = JSON.stringify(numbers) !== kitKey(library.settings)
  return (
    <section className="drawing-frame border border-base-300 bg-base-100 mt-6 p-4" aria-labelledby="kit-heading">
      <h2 id="kit-heading" className="text-xl font-bold">Rest, bar and weights</h2>
      <div className="grid gap-3 mt-4">
        <label>
          Default rest (seconds)
          <input type="number" min={0} max={3600} className="input w-full" value={numbers.restSeconds} onChange={e => setNumbers(s => ({ ...s, restSeconds: Number(e.target.value) }))} />
        </label>
        <label>
          Bar weight (kg)
          <select className="select w-full" value={numbers.bar} onChange={e => setNumbers(s => ({ ...s, bar: Number(e.target.value) }))}><KgOptions options={BARS} value={numbers.bar} /></select>
        </label>
        {STEPS.map(({ key, label, options }) => (
          <label key={key}>
            {label}
            <select className="select w-full" value={numbers[key]} onChange={e => setNumbers(s => ({ ...s, [key]: Number(e.target.value) }))}><KgOptions options={options} value={numbers[key]} /></select>
          </label>
        ))}
        <h3 className="measure">Available plate pairs</h3>
        {numbers.plates.map((p, index) => (
          <label key={p.grams} className="flex items-center justify-between">
            {`${p.grams / 1000} kg per plate`}
            <input aria-label={`${p.grams / 1000} kg pairs`} className="input w-24" type="number" min={0} max={10} value={p.pairs} onChange={e => setNumbers(s => ({ ...s, plates: s.plates.map((plate, i) => i === index ? { ...plate, pairs: Number(e.target.value) } : plate) }))} />
          </label>
        ))}
        <button type="button" className="btn btn-primary" disabled={saving || stale || !valid || !changed} onClick={() => void commit({ kind: 'settings', settings: { ...library.settings, ...numbers } }, library.revision)}>
          {changed ? 'Save rest, bar and weights' : 'Rest, bar and weights saved'}
        </button>
      </div>
    </section>
  )
}
