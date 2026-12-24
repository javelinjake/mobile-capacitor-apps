import type { MatId } from '@ld/treble-top-core'
import { matById } from '@ld/treble-top-core'
import { BeerMat } from '@/components/art/BeerMat'

/** The mats in play. Tap one to see what it does. */
export function MatRow({ mats, onPick }: { mats: readonly MatId[], onPick: (mat: MatId) => void }) {
  return (
    <ul aria-label="Your mats" className="flex h-12 items-center justify-center px-2 short:h-11">
      {mats.map(mat => (
        <li key={mat} className="min-w-0 max-w-[3.25rem] flex-1">
          <button type="button" className="pointer-events-auto flex h-12 w-full items-center justify-center short:h-11" onClick={() => onPick(mat)}>
            <BeerMat mat={mat} className="h-11 w-11 max-w-full" />
            <span className="sr-only">{matById(mat).name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
