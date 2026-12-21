import type { CSSProperties } from 'react'

/**
 * A scrolling news strip: a label block ("LATEST") and the items running right to left, joined by " · ". The moving
 * text is decoration (hidden from screen readers, which get the items once as a list). Under reduced motion it stops
 * and scrolls by hand. Renders nothing with no items.
 */
export function Ticker({
  label,
  items,
  secondsPerItem = 6,
  className = '',
}: {
  label: string
  items: string[]
  /** Speed: how long each item takes to pass. */
  secondsPerItem?: number
  className?: string
}) {
  if (items.length === 0)
    return null

  const text = items.join(' · ')
  const style = { '--ld-marquee-duration': `${Math.max(1, items.length * secondsPerItem)}s` } as CSSProperties

  return (
    <section aria-label={label} className={`flex min-h-10 items-stretch bg-base-200 text-base-content ${className}`}>
      <span className="ld-display flex shrink-0 items-center bg-error px-3 text-lg text-error-content" aria-hidden="true">{label}</span>
      <div className="ld-ticker-viewport ld-no-scrollbar relative flex min-w-0 flex-1 items-center overflow-hidden">
        <ul className="sr-only">
          {items.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
        </ul>
        <div className="ld-marquee flex w-max shrink-0 whitespace-nowrap text-lg font-semibold" style={style} aria-hidden="true">
          <span className="px-4">
            {text}
            {' · '}
          </span>
          <span className="ld-marquee-copy px-4">
            {text}
            {' · '}
          </span>
        </div>
      </div>
    </section>
  )
}
