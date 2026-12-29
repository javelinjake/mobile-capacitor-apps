import type { CustomerView } from '@ld/flea-market-core'
import type { CSSProperties } from 'react'
import { inPounds } from '@ld/flea-market-core'
import { LessIcon, MoreIcon } from '@/components/icons'

/** A pound at a time, with “Buttons, not a slider” on. */
const POUND = 1

interface PriceChoiceProps {
  /** Where it can go. It all comes from their offer and the usual price, so it says nothing about what they’d pay. */
  slider: CustomerView['slider']
  price: number
  hasButtons: boolean
  onChange: (price: number) => void
}

export function PriceChoice({ slider: { least, most, step }, price, hasButtons, onChange }: PriceChoiceProps) {
  if (hasButtons) {
    return (
      <div role="group" aria-label="Your price" className="flex h-14 items-center gap-3">
        <button type="button" className="btn btn-neutral h-14 min-h-0 w-16 p-0" aria-label="A pound less" disabled={price <= least} onClick={() => onChange(Math.max(least, price - POUND))}><LessIcon /></button>
        <output className="flex-1 text-center text-[1.75rem] font-bold tabular-nums">{inPounds(price)}</output>
        <button type="button" className="btn btn-neutral h-14 min-h-0 w-16 p-0" aria-label="A pound more" disabled={price >= most} onClick={() => onChange(Math.min(most, price + POUND))}><MoreIcon /></button>
      </div>
    )
  }
  const along = most > least ? (price - least) / (most - least) : 0
  return (
    <div className="flex h-14 items-center">
      <input
        type="range"
        className="price-slider"
        style={{ '--at': `${along * 100}%` } as CSSProperties}
        aria-label="Your price"
        aria-valuetext={inPounds(price)}
        min={least}
        max={most}
        step={step}
        value={price}
        onChange={event => onChange(Number(event.target.value))}
      />
    </div>
  )
}
