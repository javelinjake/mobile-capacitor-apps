import type { ExerciseRef } from './measures'
import type { Effort, SetValues, Workout } from './model'
import { isoDay, timeLabel } from '@/lib/dates'
import { equipmentLabel } from './measures'

const HEADINGS = ['Date', 'Start', 'Minutes', 'Exercise', 'Equipment', 'Set', 'Reps', 'Load (kg)', 'Load is', 'Time (seconds)', 'Felt', 'Session note']
const FELT: Record<Effort, string> = { easy: 'Easy', right: 'Just right', hard: 'Too hard' }

/** One cell. Text a spreadsheet would run as a formula is made plain text, as names and notes can come from a restored file. */
function cell(value: string | number | null) {
  if (value === null)
    return ''
  if (typeof value === 'number')
    return String(value)
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/** By how many are held, not by the equipment, so doubling a row marked "Each hand" gives the totals Gym shows. */
function loadIs({ equipment, hands }: ExerciseRef) {
  return equipment === 'bodyweight' ? 'Added' : hands === 2 ? 'Each hand' : 'Total'
}

/** Every finished set, one a row, oldest first. Warm-ups are rows of their own, marked, so a sum can leave them out. */
export function historyCsv(history: Workout[]) {
  const rows = history.flatMap((w) => {
    const start = [isoDay(w.startedAt), timeLabel(w.startedAt), Math.round((w.endedAt! - w.startedAt) / 60_000)]
    return w.moves.flatMap(({ exercise, warmups, sets }) => {
      const row = (set: string | number, { reps, loadGrams, seconds }: SetValues, effort: Effort | null) => [
        ...start,
        exercise.name,
        equipmentLabel[exercise.equipment],
        set,
        reps,
        loadGrams === null ? null : loadGrams / 1000,
        loadGrams === null ? null : loadIs(exercise),
        seconds ?? null,
        effort && FELT[effort],
        w.note,
      ]
      return [
        ...warmups.map(s => row('Warm-up', { reps: s.reps, loadGrams: s.loadGrams }, null)),
        ...sets.map((s, i) => row(i + 1, s.actual, s.effort)),
      ]
    })
  })
  // The mark at the front tells Excel the file is UTF-8.
  return `\uFEFF${[HEADINGS, ...rows].map(row => row.map(cell).join(',')).join('\r\n')}\r\n`
}
