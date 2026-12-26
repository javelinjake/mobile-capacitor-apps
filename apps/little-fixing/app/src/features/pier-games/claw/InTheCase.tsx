import type { InCase, Over } from '@ld/little-fixing-core'
import { placeIn, thingIs } from '../words'

/**
 * Everything in the case, for somebody who cannot see it. Pressing one is the same as a thumb on it: the claw goes there. They
 * are left out of the way of the Tab key, because a keyboard with somebody looking has the arrows.
 */
export function InTheCase({ things, isOff, onGo }: { things: readonly InCase[], isOff: boolean, onGo: (to: Over) => void }) {
  return (
    <div className="sr-only">
      <p>In the case today, counting along from the chute. Press one, and the claw goes to it:</p>
      <ul>
        {things.map(({ prize, across, back }) => (
          <li key={`${across} ${back}`}>
            <button type="button" tabIndex={-1} aria-disabled={isOff || undefined} onClick={() => isOff || onGo({ across, back })}>
              {`${thingIs({ prize })}, ${placeIn({ across, back })}`}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
