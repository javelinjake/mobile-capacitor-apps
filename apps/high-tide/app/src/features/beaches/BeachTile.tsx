import type { Beach, Save } from '@ld/high-tide-core'
import { isBeachOpen, numberOf, recordOf } from '@ld/high-tide-core'
import { Stars } from '@/components/Stars'
import { starCount } from '@/lib/words'

export interface BeachTileProps {
  beach: Beach
  save: Save
  /** The one to play now. */
  isCurrent: boolean
  onOpen: (beach: Beach) => void
  onShut: (beach: Beach) => void
}

function describe(beach: Beach, { isOpen, isCurrent, stars, wasSkipped }: { isOpen: boolean, isCurrent: boolean, stars: number, wasSkipped?: boolean }): string {
  const name = `${numberOf(beach)}, ${beach.name}`
  if (!isOpen)
    return `${name}, not open yet`
  if (stars > 0)
    return `${name}, ${starCount(stars)}`
  if (isCurrent)
    return `${name}, next to play`
  return wasSkipped ? `${name}, skipped` : name
}

/** One beach in the list: its number, and its stars once it has any. */
export function BeachTile({ beach, save, isCurrent, onOpen, onShut }: BeachTileProps) {
  const { stars, wasSkipped } = recordOf(save, beach.id)
  const isOpen = isBeachOpen(save, beach)
  const look = isCurrent ? 'bg-go' : isOpen ? 'bg-cream' : 'bg-tile-shut'
  return (
    <button
      type="button"
      aria-label={describe(beach, { isOpen, isCurrent, stars, wasSkipped })}
      aria-disabled={!isOpen}
      className={`btn h-[4.25rem] min-h-0 flex-col gap-1 rounded-[1.125rem] px-0 text-[1.5rem] leading-none text-ink shadow-none ${look}`}
      onClick={() => isOpen ? onOpen(beach) : onShut(beach)}
    >
      <span>{numberOf(beach)}</span>
      {isOpen && (stars > 0 || wasSkipped) ? <span aria-hidden="true"><Stars count={stars} size={14} on="plain" off="faint" /></span> : null}
    </button>
  )
}
