import type { Steering } from '@/lib/settings'

/** A curved arrow, the way the car will go. */
export function TurnArrow({ way, className = '' }: { way: 'left' | 'right', className?: string }) {
  return (
    <svg viewBox="-8 -90 76 98" aria-hidden="true" className={`block ${way === 'left' ? '-scale-x-100' : ''} ${className}`}>
      <path d="M0 0C6 -40 24 -58 58 -62M34 -82L60 -62L40 -38" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Where your thumbs go, over the road, until the first corner has gone by. */
export function ThumbHints({ steering }: { steering: Steering }) {
  if (steering === 'slide') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-6 flex items-center justify-center gap-8 text-paper">
        <TurnArrow way="left" className="h-16" />
        <span className="text-lg font-bold">Slide a thumb</span>
        <TurnArrow way="right" className="h-16" />
      </div>
    )
  }
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-between px-7 text-paper">
      <TurnArrow way="left" className="h-20" />
      <TurnArrow way="right" className="h-20" />
    </div>
  )
}
