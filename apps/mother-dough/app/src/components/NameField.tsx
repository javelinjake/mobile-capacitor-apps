import { lettersIn, NAME } from '@ld/mother-dough-core'
import { useId } from 'react'

interface NameFieldProps {
  name: string
  /** What is wrong with it, in words. Nothing until somebody has tried to use it. */
  wrong: string | null
  /** What there is to know about it, when nothing is wrong. */
  hint: string
  onChange: (name: string) => void
  /** Longer than fits on the label. */
  onTooLong: () => void
}

/** What goes on the label. */
export function NameField({ name, wrong, hint, onChange, onTooLong }: NameFieldProps) {
  const id = useId()

  function type(typed: string) {
    // Never cut short under somebody's fingers: one letter over is let in, and then it says so.
    if (lettersIn(typed) <= NAME.longest + 1)
      onChange(typed)
    if (lettersIn(typed) > NAME.longest)
      onTooLong()
  }

  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="text-base font-bold">Name on the jar</label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        autoCapitalize="words"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        value={name}
        aria-invalid={wrong !== null}
        aria-describedby={`${id}-about`}
        className="mt-1.5 h-[3.75rem] w-full rounded-2xl border-4 border-crust bg-base-100 px-4 text-2xl font-extrabold"
        onChange={event => type(event.target.value)}
      />
      <p id={`${id}-about`} role="status" className={`mt-3 min-h-12 text-[1.0625rem] leading-snug ${wrong ? 'font-extrabold text-jam' : ''}`}>{wrong ?? hint}</p>
    </div>
  )
}
