import type { Dot, Meter, Meters as MeterValues } from '@ld/any-other-business-core'
import type { CSSProperties } from 'react'
import { CONFIG, METERS } from '@ld/any-other-business-core'
import { METER_NAMES } from '@/lib/meter-names'
import { changeInWords } from '@/lib/words'
import { MeterIcon } from './MeterIcon'

const { full, start } = CONFIG.meters
const DANGER = `${CONFIG.nearEnd}%`

function isNearEnd(value: number): boolean {
  return Math.min(value, full - value) <= CONFIG.nearEnd
}

/** The line from empty to full, pink where it gets worrying. Close to either end the marker gets a red ring too. */
function Track({ value }: { value: number }) {
  const marker = isNearEnd(value) ? 'border-[3px] border-stamp bg-white' : 'border-2 border-shade bg-mustard'
  return (
    <span className="relative block h-[1.125rem] w-full max-w-[4.375rem]">
      <span className="absolute inset-x-0 top-[0.3125rem] h-2 overflow-hidden rounded-full bg-shade">
        <span className="absolute inset-y-0 left-0 bg-danger" style={{ width: DANGER }} />
        <span className="absolute inset-y-0 right-0 bg-danger" style={{ width: DANGER }} />
      </span>
      <span className="absolute top-[0.1875rem] h-3 w-0.5 -translate-x-1/2 bg-tick" style={{ left: `${start}%` }} />
      <span className={`meter-marker absolute top-0 h-[1.125rem] w-[1.125rem] -translate-x-1/2 rounded-full ${marker}`} style={{ '--level': value / full } as CSSProperties} />
    </span>
  )
}

const DOTS: Record<Dot, string> = { none: '', small: 'h-[0.5625rem] w-[0.5625rem]', big: 'h-4 w-4' }

interface MetersProps {
  values: MeterValues
  /** While a card is held: which meters its choice would move, and roughly how much. Never which way. */
  dots?: Record<Meter, Dot>
  /** After a vote, for players who want the numbers. */
  changes?: Record<Meter, number>
}

/** The four things that can end you. Drawn only: a screen reader is told the numbers in words instead. */
export function Meters({ values, dots, changes }: MetersProps) {
  return (
    <ul className="flex shrink-0 px-2.5 text-white" aria-hidden="true" data-testid="meters">
      {METERS.map(meter => (
        <li key={meter} className="flex min-w-0 flex-1 flex-col items-center gap-[0.1875rem] px-1">
          <span className="flex h-[1.125rem] items-center text-sm font-extrabold leading-none text-mustard" data-dot={dots?.[meter]}>
            {dots ? <span className={`rounded-full bg-mustard ${DOTS[dots[meter]]}`} /> : null}
            {!dots && changes?.[meter] ? changeInWords(changes[meter]) : null}
          </span>
          <MeterIcon meter={meter} className="h-10 w-10 short:h-8 short:w-8" />
          <Track value={values[meter]} />
          <span className="whitespace-nowrap text-sm font-semibold leading-tight">{METER_NAMES[meter]}</span>
        </li>
      ))}
    </ul>
  )
}
