import { weekdayShort } from '@/lib/workout/programme'

/** Monday first, as a UK week is written. Values are 0 = Sunday, as dates have them. */
const WEEK = [1, 2, 3, 4, 5, 6, 0]

export function WeekdayPicker({ value, onChange, label, disabled = false }: { value: number[], onChange: (weekdays: number[]) => void, label: string, disabled?: boolean }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-7 gap-1">
      {WEEK.map((day) => {
        const on = value.includes(day)
        return <button key={day} type="button" className={`btn min-h-11 px-0 text-xs ${on ? 'btn-neutral' : 'btn-outline'}`} aria-pressed={on} disabled={disabled} onClick={() => onChange(on ? value.filter(d => d !== day) : [...value, day])}>{weekdayShort[day]}</button>
      })}
    </div>
  )
}
