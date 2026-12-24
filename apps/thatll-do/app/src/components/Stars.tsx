import type { Stars as Count } from '@ld/thatll-do-core'

const STAR = 'M24 3L30 17L45 18.5L34 28.5L37 43.5L24 36L11 43.5L14 28.5L3 18.5L18 17Z'

function Star({ isWon, size, order }: { isWon: boolean, size: number, order: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path d={STAR} strokeWidth="4" strokeLinejoin="round" className="fill-no-star stroke-no-star" />
      {isWon ? <path d={STAR} strokeWidth="4" strokeLinejoin="round" className="star-won fill-star stroke-star" style={{ animationDelay: `${order * 220 + 350}ms` }} /> : null}
    </svg>
  )
}

/** Out of three. `isNew`: they are being won now, so they arrive one at a time. */
export function Stars({ count, size, isNew = false, className = '' }: { count: Count, size: number, isNew?: boolean, className?: string }) {
  return (
    <span role="img" aria-label={`${count} of 3 stars`} className={`inline-flex shrink-0 ${isNew ? 'stars-arriving' : ''} ${className}`}>
      {[1, 2, 3].map(star => <Star key={star} isWon={star <= count} size={size} order={star} />)}
    </span>
  )
}
