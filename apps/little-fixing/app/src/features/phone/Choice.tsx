import { Pick } from '@/components/Pick'

/** One of a few settings, each in a word or two. */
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
    <Pick label={label} columns={columns} options={options} value={value} onPick={onChange}>
      {option => <span className={looks?.[option]}>{words[option]}</span>}
    </Pick>
  )
}
