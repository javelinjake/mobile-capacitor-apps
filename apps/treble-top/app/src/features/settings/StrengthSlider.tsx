import { STRENGTH } from '@ld/treble-top-core'
import { useId } from 'react'
import { changeSettings, useSettings } from '@/lib/save/game'

/** In words, for a screen reader: the number would mean nothing. */
function sayStrength(strength: number): string {
  if (strength < STRENGTH.usual)
    return `Softer, ${Math.round((STRENGTH.usual - strength) * 100)}% less than usual`
  return strength > STRENGTH.usual ? `Harder, ${Math.round((strength - STRENGTH.usual) * 100)}% more than usual` : 'The usual'
}

/** How hard a good flick is for this player. The three warm-up throws set it, and this puts it right by hand. */
export function StrengthSlider() {
  const { strength } = useSettings()
  const id = useId()
  return (
    <li className="px-4 py-3">
      <label htmlFor={id} className="block text-base font-semibold">Flick strength</label>
      <p id={`${id}-about`} className="text-sm text-base-content/90">For short or stiff thumbs. Left if your darts drop low, right if they fly high.</p>
      <input
        id={id}
        type="range"
        className="range range-xl range-primary my-2 w-full [--range-bg:var(--color-panel)] [--range-thumb:var(--color-base-content)]"
        min={STRENGTH.least}
        max={STRENGTH.most}
        step={STRENGTH.step}
        value={strength}
        aria-valuetext={sayStrength(strength)}
        aria-describedby={`${id}-about`}
        onChange={event => changeSettings({ strength: Number(event.target.value) })}
      />
    </li>
  )
}
