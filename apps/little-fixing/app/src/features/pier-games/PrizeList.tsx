import type { PrizeKind } from '@ld/little-fixing-core'
import { NUMBERS } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { KIND_ICONS } from './prizes'
import { PRIZE_NAMES } from './words'

/** What each number wins today. The one you have won is marked. */
export function PrizeList({ kinds, won }: { kinds: ReadonlySet<PrizeKind>, won: PrizeKind | null }) {
  return (
    <ul className="lf-numbers" aria-label="What the numbers win">
      {NUMBERS.flatMap((kind, index) => kinds.has(kind)
        ? [(
            <li key={kind} aria-current={kind === won || undefined}>
              <span className="text-2xl leading-none">{index + 1}</span>
              <Icon id={KIND_ICONS[kind]} times={2} />
              <span className="sr-only">{PRIZE_NAMES[kind]}</span>
            </li>
          )]
        : [])}
    </ul>
  )
}
