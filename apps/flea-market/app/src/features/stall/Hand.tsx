import type { CSSProperties } from 'react'
import { STALL } from '@ld/flea-market-core'
import hand from '@/assets/hand.svg?url&no-inline'

/** The middle of a space, as a share of the whole grid. */
const middle = (at: number) => ({ x: (at % STALL.across + 0.5) / STALL.across, y: (Math.floor(at / STALL.across) + 0.5) / STALL.across })

/** Shows somebody who has never played how to put two together: over the grid, from one to the other and back again. */
export function DragHand({ from, to }: { from: number, to: number }) {
  const start = middle(from)
  const end = middle(to)
  const places = { '--x0': start.x, '--y0': start.y, '--x1': end.x, '--y1': end.y } as CSSProperties
  return (
    <div aria-hidden="true" className="drag-hand" style={places}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={`M${start.x * 100} ${start.y * 100}Q${(start.x + end.x) * 50} ${(start.y + end.y) * 50 + 7} ${end.x * 100} ${end.y * 100}`} className="stroke-stripe" fill="none" strokeWidth="1.3" strokeDasharray="1.8 2.8" strokeLinecap="round" />
      </svg>
      <img src={hand} alt="" draggable={false} />
    </div>
  )
}

/** A hand that presses whatever it is put on. */
export function TapHand({ className }: { className: string }) {
  return <img src={hand} alt="" aria-hidden="true" draggable={false} className={`tap-hand pointer-events-none absolute z-20 ${className}`} />
}
