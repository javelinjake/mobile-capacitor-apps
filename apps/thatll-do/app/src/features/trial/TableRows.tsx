import type { PlacedRow } from '@ld/thatll-do-core'
import { lostWords, timeWords } from './trial-words'

export type TableRow = PlacedRow & { isYou: boolean }

/** Best first. Their own row is yellow, and stays in sight however long the table is. */
export function TableRows({ rows }: { rows: readonly TableRow[] }) {
  return (
    <ol aria-label="This week’s table" className="-mx-2.5 flex flex-col">
      {rows.map(row => (
        <li
          key={row.id}
          className={`flex min-h-[3.25rem] items-center gap-3 rounded-[1.125rem] py-1.5 pl-3 pr-3.5 text-[1.1875rem] leading-tight ${row.isYou ? 'sticky bottom-0 top-0 z-[1] bg-star' : ''}`}
        >
          <span className="w-7 shrink-0 font-bold">
            {row.place ?? '–'}
            {row.place ? <span className="sr-only">.</span> : null}
          </span>
          <span className="min-w-0 flex-1 truncate font-semibold">{row.isYou ? 'You' : row.name}</span>
          <span className="shrink-0 text-right">
            {row.best
              ? (
                  <>
                    <span className="block font-semibold">{timeWords(rows, row)}</span>
                    <span className="block text-[1.0625rem] font-medium">{lostWords(row.best.lost)}</span>
                  </>
                )
              : <span className="text-[1.0625rem] font-medium">not been yet</span>}
          </span>
        </li>
      ))}
    </ol>
  )
}
