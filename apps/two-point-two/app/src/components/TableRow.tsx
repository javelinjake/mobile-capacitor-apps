import type { Row } from '@ld/two-point-two-core'
import type { ReactNode } from 'react'
import { timeWords } from '@/lib/words'
import { Figure } from './Figure'

/** One line of a day's table. Yours is the black one, and only the quickest time of all is purple. */
export function TableLine({ place, name, isYou = false, children }: { place: number, name: string, isYou?: boolean, children: ReactNode }) {
  return (
    <li className={`flex min-h-[2.875rem] items-center gap-3 px-3.5 py-1 ${isYou ? 'bg-tar text-white' : 'bg-white text-tar'}`}>
      <span className="w-6 shrink-0 font-big text-lg font-bold">{place}</span>
      <span className="min-w-0 flex-1 truncate text-lg font-semibold">{name}</span>
      <span className="shrink-0 font-big text-[1.375rem] font-bold">{children}</span>
    </li>
  )
}

export function TableRow({ row: { name, time, isYou, walkedAway }, place }: { row: Row, place: number }) {
  // Purple cannot be read on black, so on your own line first place has to do.
  return (
    <TableLine place={place} name={isYou ? 'You' : name} isYou={isYou}>
      {time === undefined
        ? <span className="text-lg">{walkedAway ? 'Walked off' : 'Wheel fell off'}</span>
        : <Figure className={place === 1 && !isYou ? 'text-best' : ''}>{timeWords(time)}</Figure>}
    </TableLine>
  )
}

export const TABLE = 'flex flex-col gap-0.5 overflow-hidden rounded-box'
