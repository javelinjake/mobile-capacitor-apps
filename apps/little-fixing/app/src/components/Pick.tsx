import type { ReactNode } from 'react'
import { haptics } from '@/lib/feedback'

/** One of a few, all in sight, with radio buttons underneath, so the arrow keys and a screen reader know what they are. What is on each is up to the page. */
export function Pick<Option extends string | number>({ label, columns, options, value, onPick, children }: {
  label: string
  columns: string
  options: readonly Option[]
  /** Nothing until you have said. */
  value: string | number | undefined
  onPick: (option: Option) => void
  children: (option: Option) => ReactNode
}) {
  return (
    <fieldset className={`grid gap-2 ${columns}`}>
      <legend className="mb-1">{label}</legend>
      {options.map(option => (
        <label key={option} className="lf-choice">
          <input
            type="radio"
            name={label}
            className="sr-only"
            checked={option === value}
            onChange={() => {
              haptics.tick()
              onPick(option)
            }}
          />
          {children(option)}
        </label>
      ))}
    </fieldset>
  )
}
