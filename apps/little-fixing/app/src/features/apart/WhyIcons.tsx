import type { BreakId } from '@ld/little-fixing-core'
import { breakCalled } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'

/** Three pictures to choose between, always in the same order. One you have tried is only marked, and can be tried again. */
export function WhyIcons({ picks, wrong, chosen, onPick }: {
  picks: readonly BreakId[]
  wrong: BreakId | null
  /** Where the arrow keys have got to, which is the one A picks. */
  chosen: BreakId | null
  onPick: (how: BreakId) => void
}) {
  return (
    <ul className="lf-whys" data-arrows data-haptics="none">
      {picks.map(id => (
        <li key={id} className="flex">
          <button type="button" className="lf-choice lf-why" data-why={id} data-main={chosen === id || undefined} data-chosen={chosen === id || undefined} data-wrong={wrong === id || undefined} onClick={() => onPick(id)}>
            <Icon id={`break-${id}`} times={4} />
            <span className="text-lg leading-none">{breakCalled(id).name}</span>
            {wrong === id ? <span className="sr-only">, not that</span> : null}
          </button>
        </li>
      ))}
    </ul>
  )
}
