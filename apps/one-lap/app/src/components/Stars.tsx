import type { CSSProperties } from 'react'
import { MOST_STARS } from '@ld/one-lap-core'

/** One star: filled in once it has been won. */
export function StarIcon({ isHeld = true, className = 'size-5' }: { isHeld?: boolean, className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`block flex-none ${className}`}>
      <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill={isHeld ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

/** The stars held on a track, out of three. `fresh` is how many of them came just now. */
export function Stars({ held, fresh = 0, size, className = '' }: { held: number, fresh?: number, size?: string, className?: string }) {
  return (
    <span role="img" aria-label={`${held} of ${MOST_STARS} stars`} className={`inline-flex shrink-0 gap-0.5 ${className}`}>
      {Array.from({ length: MOST_STARS }, (_, i) => (
        <span key={i} className={i < held && i >= held - fresh ? 'ld-pop' : ''} style={{ '--ld-delay': `${(i - held + fresh) * 160}ms` } as CSSProperties}>
          <StarIcon isHeld={i < held} {...(size ? { className: size } : {})} />
        </span>
      ))}
    </span>
  )
}
