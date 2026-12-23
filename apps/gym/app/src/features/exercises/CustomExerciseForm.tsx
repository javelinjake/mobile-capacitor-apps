import type { Exercise } from '@/lib/workout/exercises'
import type { Equipment, Measure, Pattern } from '@/lib/workout/measures'
import { useState } from 'react'
import { defaultHands, defaultMeasure, EQUIPMENT, equipmentLabel, guessPattern, isLoaded, measureLabel, measuresFor, patternLabel, PATTERNS } from '@/lib/workout/measures'

const SENTENCE: Record<Measure, string> = { 'load-reps': 'Logged as weight and reps.', 'reps': 'Logged as reps.', 'time': 'Logged as time.', 'load-time': 'Logged as weight and time.' }

/**
 * Two fields: a name and what it is done with. How it is measured, held and filed follows from those, is said in one
 * line, and can be changed. The name starts as whatever was searched for, since that is usually the missing exercise.
 */
export function CustomExerciseForm({ query, taken, busy, onAdd }: { query: string, taken: (name: string, equipment: Equipment) => boolean, busy: boolean, onAdd: (exercise: Exercise) => void }) {
  const [typed, setTyped] = useState<string | null>(null)
  const [equipment, setEquipment] = useState<Equipment>('barbell')
  const [chosen, setChosen] = useState<{ measure?: Measure, hands?: 1 | 2, pattern?: Pattern | '' }>({})
  const [changing, setChanging] = useState(false)
  const name = (typed ?? query).trim()
  const options = measuresFor(equipment)
  const measure = chosen.measure && options.includes(chosen.measure) ? chosen.measure : defaultMeasure(equipment, name)
  const held = equipment === 'dumbbells' || equipment === 'kettlebell'
  const hands = held ? chosen.hands ?? defaultHands(equipment) : 1
  const pattern = equipment === 'cardio' ? 'cardio' : chosen.pattern ?? guessPattern(name) ?? ''
  const duplicate = name !== '' && taken(name, equipment)

  return (
    <section className="mt-5 border border-base-300 bg-base-100 p-4" aria-labelledby="custom-heading">
      <h2 id="custom-heading" className="text-lg font-bold">Custom exercise</h2>
      <label className="measure mt-3 block">
        Name
        <input className="input mt-1 w-full" value={typed ?? query} maxLength={120} onChange={event => setTyped(event.target.value)} />
      </label>
      <label className="measure mt-3 block">
        Equipment
        <select className="select mt-1 w-full" value={equipment} onChange={event => setEquipment(event.target.value as Equipment)}>{EQUIPMENT.map(e => <option key={e} value={e}>{equipmentLabel[e]}</option>)}</select>
      </label>
      <div className="mt-3 flex min-h-11 items-center justify-between gap-3">
        <p className="text-sm">{SENTENCE[measure]}</p>
        {equipment !== 'cardio' && <button type="button" className="btn btn-ghost" aria-expanded={changing} onClick={() => setChanging(!changing)}>{changing ? 'Done' : 'Change'}</button>}
      </div>
      {changing && equipment !== 'cardio' && (
        <div className="grid gap-3">
          <label className="measure block">
            Measured by
            <select className="select mt-1 w-full" value={measure} onChange={event => setChosen(c => ({ ...c, measure: event.target.value as Measure }))}>{options.map(m => <option key={m} value={m}>{measureLabel[m]}</option>)}</select>
          </label>
          {held && isLoaded({ measure }) && (
            <label className="measure block">
              Weight is
              <select className="select mt-1 w-full" value={hands} onChange={event => setChosen(c => ({ ...c, hands: event.target.value === '2' ? 2 : 1 }))}>
                <option value={2}>Per hand, one in each</option>
                <option value={1}>A single weight</option>
              </select>
            </label>
          )}
          <label className="measure block">
            Movement
            <select className="select mt-1 w-full" value={pattern} onChange={event => setChosen(c => ({ ...c, pattern: event.target.value as Pattern | '' }))}>
              <option value="">Not sure</option>
              {PATTERNS.filter(p => p !== 'cardio').map(p => <option key={p} value={p}>{patternLabel[p]}</option>)}
            </select>
          </label>
        </div>
      )}
      {duplicate && <p className="mt-2 text-sm">{`${name} is already in the list above.`}</p>}
      <button type="button" className="btn btn-outline mt-3 w-full" disabled={busy || !name || duplicate} onClick={() => onAdd({ id: 'new-custom', name, equipment, measure, hands, pattern: pattern || null, aliases: [] })}>Add custom exercise</button>
    </section>
  )
}
