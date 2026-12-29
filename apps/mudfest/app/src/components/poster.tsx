import type { ReactNode } from 'react'

/** The band of black poster along the bottom of the screen, torn along the top. */
export function Panel({ children, className = '' }: { children: ReactNode, className?: string }) {
  return (
    <section className={`mf-panel relative flex flex-col gap-3 bg-base-100 px-4 pt-3 ${className}`} style={{ paddingBottom: 'calc(0.75rem + var(--safe-bottom))' }}>
      {children}
    </section>
  )
}

/** A poster's headline. */
export function Title({ children, className = 'text-3xl' }: { children: ReactNode, className?: string }) {
  return <h1 className={`mf-title text-primary ${className}`}>{children}</h1>
}

/** How big a draw a band is, out of five. The words are on the thing it is part of. */
export function Pull({ of }: { of: number }) {
  return (
    <span className="flex gap-1" aria-hidden="true">
      {[1, 2, 3, 4, 5].map(pip => <span key={pip} className={`h-2 w-3.5 -skew-x-12 rounded-[2px] ${pip <= of ? 'bg-current' : 'bg-current opacity-20'}`} />)}
    </span>
  )
}

/** Three stars, the ones earned in yellow. `pops` brings them in one at a time. */
export function Stars({ of, pops = false, className = 'size-12' }: { of: number, pops?: boolean, className?: string }) {
  return (
    <span role="img" aria-label={`${of} ${of === 1 ? 'star' : 'stars'} out of 3`} className="flex gap-1.5">
      {[1, 2, 3].map(star => (
        <svg
          key={star}
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={`${className} ${star <= of ? `text-primary ${pops ? 'mf-star' : ''}` : 'text-base-300'}`}
          style={pops ? { animationDelay: `${star * 260}ms` } : undefined}
        >
          <path fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" d="M12 2.6l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.8 3.2 1.3-6.5L2.6 9.4l6.6-.8z" />
        </svg>
      ))}
    </span>
  )
}

/** A bar that fills: mood, mud, lines, or how many people there is enough beer for. */
export function Fill({ label, of, className = 'bg-primary' }: { label: string, of: number, className?: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, of)) * 100)
  return (
    <span role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="block h-2 overflow-hidden rounded-full bg-base-300">
      <span className={`mf-fill block h-full origin-left rounded-full ${className}`} style={{ transform: `scaleX(${Math.max(0.03, percent / 100)})` }} />
    </span>
  )
}
