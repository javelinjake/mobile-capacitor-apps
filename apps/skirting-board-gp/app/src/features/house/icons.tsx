import type { ReactNode } from 'react'

/** Line icons in the blueprint style: stroked in the text colour, square ends. Decorative; the labels name things. */
function Line({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      {children}
    </svg>
  )
}

export function GarageIcon() {
  return (
    <Line>
      <path d="M3 10 12 4l9 6v10H3z" />
      <path d="M7 20v-6h10v6M8 17h8" />
    </Line>
  )
}

export function TrackIcon() {
  return (
    <Line>
      <path d="M7 6h10a4 4 0 0 1 0 8h-6a2 2 0 0 0 0 4h8" />
      <path d="M7 6a4 4 0 0 0 0 8h1" />
    </Line>
  )
}

export function ResearchIcon() {
  return (
    <Line>
      <path d="M9 3h6M10 3v6l-5 10h14l-5-10V3" />
      <path d="M7.5 14h9" />
    </Line>
  )
}

export function CollectionIcon() {
  return (
    <Line>
      <path d="M6 7h12v13H6z" />
      <path d="M9 4h12v13" />
      <path d="M8 15l2-3h4l2 3" />
    </Line>
  )
}

export function MovingIcon() {
  return (
    <Line>
      <path d="M7 4h10v4a5 5 0 0 1-10 0z" />
      <path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8l-1-3H9z" />
    </Line>
  )
}

export function GearIcon() {
  return (
    <Line>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
    </Line>
  )
}

export function FlagIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
      {[0, 1, 2, 3].map(row => [0, 1, 2, 3].map(column => (row + column) % 2 === 0
        ? <rect key={`${row}-${column}`} x={2 + column * 4} y={2 + row * 4} width="4" height="4" fill="currentColor" />
        : null))}
    </svg>
  )
}

/** The credit coin: a star in a ring, as in the concept. */
export function CoinIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" fill="var(--color-primary)" stroke="var(--color-primary-content)" strokeWidth="1.5" />
      <path d="M10 4.8l1.5 3.3 3.6.4-2.7 2.4.8 3.5L10 12.6l-3.2 1.8.8-3.5-2.7-2.4 3.6-.4z" fill="var(--color-primary-content)" />
    </svg>
  )
}
