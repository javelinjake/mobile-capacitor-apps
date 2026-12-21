import { PALETTE } from '@ld/brick-car-core'

/** Twelve big swatches. Colour is shown by name too, so it never depends on seeing the colour alone. */
export function ColourPicker({ value, onPick }: { value: string, onPick: (id: string) => void }) {
  return (
    <div className="panel grid grid-cols-6 gap-2 p-2" role="radiogroup" aria-label="Colour">
      {PALETTE.map(colour => (
        <button
          key={colour.id}
          type="button"
          role="radio"
          aria-checked={colour.id === value}
          aria-label={colour.label}
          onClick={() => onPick(colour.id)}
          className={`grid h-11 w-11 place-items-center rounded-lg border-2 ${colour.id === value ? 'border-white' : 'border-black/30'}`}
          style={{ background: colour.hex }}
        >
          {colour.id === value && <span className="text-lg font-black text-black mix-blend-difference">✓</span>}
        </button>
      ))}
    </div>
  )
}
