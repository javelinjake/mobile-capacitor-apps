import type { TableRow } from '@ld/flea-market-core'
import { inPounds, nameOf, personById, playFair, readMoves, salesOf } from '@ld/flea-market-core'
import { BottomSheet } from '@ld/mobile-ui'
import { useMemo } from 'react'
import { PersonPicture } from '@/components/art/PersonPicture'
import { ThingPicture } from '@/components/art/ThingPicture'
import { sayTally } from './words'

/** Every sale somebody made on a Sunday. It is worked out here, by playing their day again. */
export function HowSheet({ row, date, onClose }: { row: TableRow | null, date: string, onClose: () => void }) {
  const sales = useMemo(() => {
    const day = row?.moves ? playFair(date, readMoves(row.moves) ?? []) : null
    return day ? salesOf(day) : []
  }, [row, date])

  return (
    <BottomSheet open={row !== null} title={row ? `How ${row.isMe ? 'you' : row.name} did it` : ''} onClose={onClose}>
      {row
        ? (
            <div className="mx-auto max-w-md pb-1">
              <p className="text-[1.125rem] font-semibold">{`${inPounds(row.takings)}. ${sayTally(row)}.`}</p>
              <ol className="mt-2 flex flex-col divide-y-2 divide-soft-line">
                {sales.map(({ who, thing, price, usual, isFirstOffer }, at) => (
                  // A day that is over never changes order.
                  // eslint-disable-next-line react/no-array-index-key
                  <li key={at} className="flex items-center gap-2 py-1.5">
                    <PersonPicture who={who} className="h-12 w-11 shrink-0 object-contain" />
                    <ThingPicture thing={thing} className="h-12 w-12 shrink-0 object-contain" />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block text-[1.0625rem] font-bold">{`${personById(who).name}, ${nameOf(thing).toLowerCase()}`}</span>
                      <span className="block text-base text-quiet">{isFirstOffer ? 'Took the first offer' : `Usually ${inPounds(usual)}`}</span>
                    </span>
                    <span className="text-[1.1875rem] font-bold tabular-nums">{inPounds(price)}</span>
                  </li>
                ))}
              </ol>
              {sales.length === 0 ? <p className="mt-2 text-[1.0625rem]">Nobody bought a thing.</p> : null}
            </div>
          )
        : null}
    </BottomSheet>
  )
}
