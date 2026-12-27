import type { Ref } from 'react'
import { MONTHS } from '@ld/little-fixing-core'
import { comeTo, headingOf } from './come-to'

/** The twelve months in the order of the game’s year. Each goes to its own heading further down. */
export function MonthButtons({ ref }: { ref: Ref<HTMLElement> }) {
  return (
    <nav ref={ref} tabIndex={-1} aria-label="Go to a month" className="grid scroll-mt-3 grid-cols-4 gap-1.5 outline-none">
      {MONTHS.map(month => (
        <button key={month} type="button" className="btn px-0" aria-label={month} onClick={() => comeTo(document.getElementById(headingOf(month)))}>{month.slice(0, 3)}</button>
      ))}
    </nav>
  )
}
