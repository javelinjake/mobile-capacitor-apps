import type { ReactNode } from 'react'
import type { Row } from '@/lib/race/standings'
import { lapWords } from '@ld/one-lap-core'

/** Places, names and times. Yours is the yellow one. */
export function LapRows({ rows, isTight = false, isPicked, onPick, under, children }: {
  rows: readonly Row[]
  isTight?: boolean
  isPicked?: (row: Row) => boolean
  /** Makes every row but your own a button. */
  onPick?: (row: Row) => void
  /** A smaller line under the time. */
  under?: (row: Row) => string | null
  children?: ReactNode
}) {
  return (
    <ol className="flex flex-col">
      {rows.map((row) => {
        const small = under?.(row)
        const look = `grid w-full grid-cols-[1.875rem_1fr_auto] items-center gap-x-2 rounded-field px-3 text-left text-[1.1875rem] font-semibold leading-tight ${isTight ? 'py-2.75 short:py-1.5' : 'min-h-11 py-2'}`
        const inside = (
          <>
            <span className="font-race text-[1.625rem] font-extrabold leading-none">{row.place}</span>
            <span className="truncate">
              {row.name}
              {row.hasGoldWing ? <span className="ml-2 inline-block rounded-selector bg-tarmac px-1.5 py-0.5 align-middle text-xs font-bold text-you">Gold wing</span> : null}
            </span>
            <span className="text-right">
              {lapWords(row.lap.steps)}
              {small ? <span className="block text-[0.9375rem] font-medium">{small}</span> : null}
            </span>
          </>
        )
        return (
          <li key={row.id}>
            {onPick && !row.isMe
              ? <button type="button" aria-pressed={isPicked?.(row) ?? false} className={`${look} cursor-pointer aria-pressed:bg-tarmac aria-pressed:text-paper`} onClick={() => onPick(row)}>{inside}</button>
              : <div className={`${look} ${row.isMe ? 'bg-you' : ''}`}>{inside}</div>}
          </li>
        )
      })}
      {children}
    </ol>
  )
}
