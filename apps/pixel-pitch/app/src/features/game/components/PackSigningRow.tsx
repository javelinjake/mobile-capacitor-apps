import type { Player } from '@ld/pixel-pitch-core'
import type { CardTag } from './PlayerCard'
import { useLayoutEffect, useRef, useState } from 'react'
import { PlayerCard } from './PlayerCard'

/** A card's own size in pixels, before scaling. */
const CARD_WIDTH = 48
/** The biggest the cards are drawn here, and the smallest before they wrap onto a second row. */
const MAX_SCALE = 2
const MIN_SCALE = 1.5
/** The gap between cards (Tailwind's gap-2). */
const GAP = 8

/**
 * How many cards go on a row and how big, so the row fits the width it has: all on one row when they fit at
 * `MIN_SCALE` or more, else as many rows as needed. A small phone (320 px) gets three cards a little smaller.
 */
function fitCards(width: number, count: number) {
  const scaleFor = (perRow: number) => (width - GAP * (perRow - 1)) / (perRow * CARD_WIDTH)
  let perRow = Math.max(1, count)
  while (perRow > 1 && scaleFor(perRow) < MIN_SCALE)
    perRow--
  return { perRow, scale: Math.max(1, Math.min(MAX_SCALE, scaleFor(perRow))) }
}

export interface SigningSlot {
  key: string
  player: Player
  rating: number
  tag: CardTag
  /** The line under the card, and whether it is good news (green). */
  line: string
  good: boolean
  choice: 'sign' | 'sell'
  sellValue: number
}

/**
 * The pack's players side by side, each with Sign or Sell under it. The cards scale to the width, and Sign and Sell
 * stack, so the row fits a 320 px phone with no sideways scrolling and every button a full 44 px to tap.
 */
export function PackSigningRow({ slots, kit, reduced, onChoose }: { slots: SigningSlot[], kit: readonly [string, string], reduced: boolean, onChoose: (position: number, choice: 'sign' | 'sell') => void }) {
  const ref = useRef<HTMLUListElement>(null)
  const [width, setWidth] = useState<number | null>(null)
  useLayoutEffect(() => {
    const list = ref.current
    if (!list)
      return
    const measure = () => setWidth(list.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => observer.disconnect()
  }, [])
  // Until the row is measured, the smallest size: it always fits, and the measure follows before the first paint.
  const { scale } = width === null ? { scale: MIN_SCALE } : fitCards(width, slots.length)
  const cardWidth = CARD_WIDTH * scale

  return (
    <ul ref={ref} className="flex w-full flex-wrap justify-center gap-2">
      {slots.map((slot, position) => (
        <li key={slot.key} className="flex flex-col items-center gap-2" style={{ width: cardWidth, animation: reduced ? undefined : `pp-card-in 280ms cubic-bezier(.2,.8,.2,1) ${position * 70}ms both` }}>
          <PlayerCard player={slot.player} rating={slot.rating} kit={kit} scale={scale} tag={slot.tag} />
          <span className={`flex min-h-10 w-full items-center justify-center text-center text-sm leading-tight break-words ${slot.good ? 'text-success' : 'text-muted'}`}>{slot.line}</span>
          <div className="join join-vertical mt-auto w-full" role="radiogroup" aria-label={`${slot.player.name}: sign or sell`}>
            {(['sign', 'sell'] as const).map(choice => (
              <button
                key={choice}
                type="button"
                role="radio"
                aria-checked={slot.choice === choice}
                className={`btn join-item btn-sm min-h-11 w-full px-1 ${slot.choice === choice ? (choice === 'sign' ? 'btn-primary' : 'btn-secondary') : 'btn-ghost'}`}
                onClick={() => onChoose(position, choice)}
              >
                {choice === 'sign' ? 'Sign' : `Sell ${slot.sellValue}`}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  )
}
