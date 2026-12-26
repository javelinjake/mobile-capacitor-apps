import type { Save } from '@ld/little-fixing-core'
import { stampsOnACard, village } from '@ld/little-fixing-core'

/** The card on the counter: how many stamps are on it, and how far it is to the free one. Dov stamps the same card. */
export function StampCard({ save }: { save: Save }) {
  const spaces = stampsOnACard(village)
  const stamps = Math.min(save.stamps, spaces)
  const more = spaces - stamps
  return (
    <div className="lf-card">
      <p>{more === 0 ? 'Your card’s full. The next spool’s free.' : `Pat’s card. ${more === spaces ? `One spool in ${village.rules.stamps.freeSpoolEvery} is free` : `${more} more, then one free`}.`}</p>
      <div className="flex gap-1" role="img" aria-label={`${stamps} of ${spaces} stamps`}>
        {Array.from({ length: spaces }, (_, space) => <span key={space} className={space < stamps ? 'lf-stamp lf-stamped' : 'lf-stamp'} />)}
      </div>
    </div>
  )
}
