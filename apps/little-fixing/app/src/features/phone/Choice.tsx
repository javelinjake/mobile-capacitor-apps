import { haptics } from '@/lib/feedback'

/** One of a few, all in sight. Radio buttons underneath, so the arrow keys and a screen reader know what they are. */
export function Choice<Value extends string>({ label, columns, options, words, looks, value, onChange }: {
  label: string
  columns: string
  options: readonly Value[]
  words: Record<Value, string>
  /** A class for each, when the word is an example of itself. */
  looks?: Record<Value, string>
  value: Value
  onChange: (value: Value) => void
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
              onChange(option)
            }}
          />
          <span className={looks?.[option]}>{words[option]}</span>
        </label>
      ))}
    </fieldset>
  )
}
