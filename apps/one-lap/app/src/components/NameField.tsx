import { DRIVER_NAME_LENGTH } from '@ld/one-lap-core'

const FIELD = 'h-14.5 w-full rounded-field border-3 px-3.5 text-xl font-semibold'

/** A big field with its question over it. `isFilled` is the white one, for the thing a screen most wants. */
export function BigField({ label, value, onChange, isFilled = false, ...input }: {
  label: string
  value: string
  onChange: (value: string) => void
  isFilled?: boolean
  maxLength?: number
  placeholder?: string
  autoComplete?: string
  autoCapitalize?: string
  spellCheck?: boolean
  enterKeyHint?: 'done' | 'go' | 'next'
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[1.0625rem] font-semibold">
      {label}
      <input
        {...input}
        type="text"
        value={value}
        className={`${FIELD} ${isFilled ? 'border-paper bg-paper text-tarmac placeholder:text-tarmac/60' : 'border-paper bg-transparent text-paper placeholder:text-quiet'}`}
        onChange={event => onChange(event.target.value)}
      />
    </label>
  )
}

/** Asked once, the first time anybody else will see it. */
export function NameField({ value, onChange }: { value: string, onChange: (value: string) => void }) {
  return <BigField label="What do your mates call you?" value={value} onChange={onChange} isFilled maxLength={DRIVER_NAME_LENGTH.most} autoComplete="given-name" autoCapitalize="words" enterKeyHint="done" />
}
