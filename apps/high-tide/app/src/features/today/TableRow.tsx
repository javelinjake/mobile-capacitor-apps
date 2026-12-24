import type { Row } from '@ld/high-tide-core'
import { percentLeft } from '@ld/high-tide-core'
import { Stars } from '@/components/Stars'
import { inWords, scoopCount } from '@/lib/words'

/** One go in the daily table. Yours is the yellow one. */
export function TableRow({ row: { name, scoops, left, stars, lostOn, isYou }, place }: { row: Row, place: number }) {
  return (
    <li className={`flex min-h-[4rem] items-center gap-3 rounded-[1.125rem] px-4 py-1.5 ${isYou ? 'bg-go text-ink' : 'bg-panel-raised text-white'}`}>
      <span className="w-5 shrink-0 font-big text-lg">{place}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[1.1875rem] font-bold leading-tight">{isYou ? 'You' : name}</span>
        <span className="block text-base font-semibold leading-snug">{left > 0 ? `${scoopCount(scoops)}, ${percentLeft(left)}% standing` : `Washed away on wave ${inWords(lostOn ?? 1)}`}</span>
      </span>
      {left > 0 ? <Stars count={stars} size={22} on={isYou ? 'plain' : 'won'} off={isYou ? 'faint' : 'dim'} /> : null}
    </li>
  )
}
