import { PALETTE } from '@ld/brick-car-core'

/** Every colour as a swatch: plastic, then metal, glass and glow. Each is named too, so it never depends on sight alone. */
export function ColourPicker({ value, onPick, columns = 8 }: { value: string, onPick: (id: string) => void, columns?: 6 | 8 }) {
  return (
    <div className={`panel grid max-h-full gap-1.5 overflow-y-auto p-2 ${columns === 6 ? 'grid-cols-6' : 'grid-cols-8'}`} role="radiogroup" aria-label="Colour">
      {PALETTE.map(colour => (
        <button
          key={colour.id}
          type="button"
          role="radio"
          aria-checked={colour.id === value}
          aria-label={colour.label}
          onClick={() => onPick(colour.id)}
          className={`grid h-10 w-10 place-items-center rounded-lg border-2 ${colour.id === value ? 'border-white' : 'border-black/30'}`}
          style={{ background: swatch(colour.hex, colour.finish) }}
        >
          {colour.id === value && <span className="text-lg font-black text-white" style={{ textShadow: '0 0 3px #000, 0 0 3px #000' }}>✓</span>}
        </button>
      ))}
    </div>
  )
}

/** Metal shines, glass is half clear and glow has a bright middle, so the four kinds can be told apart. */
function swatch(hex: string, finish = 'plastic') {
  if (finish === 'metal')
    return `linear-gradient(135deg, ${hex} 25%, #ffffffcc 48%, ${hex} 70%)`
  if (finish === 'glass')
    return `linear-gradient(135deg, ${hex}cc 45%, #ffffff66 50%, ${hex}88 100%)`
  if (finish === 'glow')
    return `radial-gradient(circle, #fff 10%, ${hex} 60%)`
  return hex
}
