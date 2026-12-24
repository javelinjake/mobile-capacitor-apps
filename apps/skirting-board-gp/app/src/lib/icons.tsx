import type { Medal, UpgradeId } from '@ld/skirting-board-gp-core'
import type { ReactNode } from 'react'

/** Line icons in the blueprint style: stroked in the text colour, square ends. Decorative; the labels name things. */
function Line({ children, className = 'size-6' }: { children: ReactNode, className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      {children}
    </svg>
  )
}

const UPGRADE_PATHS: Record<UpgradeId, ReactNode> = {
  motor: <path d="M13 3 5 14h6l-1 7 8-11h-6z" />,
  tap: (
    <>
      <path d="M9 12V5.5a1.5 1.5 0 0 1 3 0V11l5 1.2a2 2 0 0 1 1.5 2.3L17.5 21h-7L6 15l1.5-1.5z" />
      <path d="M6 5.5a4.5 4.5 0 0 1 9 0" />
    </>
  ),
  car: (
    <>
      <path d="M2.5 16v-4l3-1 2.5-4h7l3 4 3.5 1v4z" />
      <circle cx="7.5" cy="16.5" r="2" />
      <circle cx="16.5" cy="16.5" r="2" />
    </>
  ),
  sponsor: (
    <>
      <path d="M4 10v4h3l9 5V5l-9 5z" />
      <path d="M19 9.5v5M7 14l1.5 6H11" />
    </>
  ),
}

export function UpgradeIcon({ id }: { id: UpgradeId }) {
  return <Line className="size-5 shrink-0">{UPGRADE_PATHS[id]}</Line>
}

export function GearIcon() {
  return (
    <Line>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
    </Line>
  )
}

export function BatteryIcon() {
  return (
    <svg viewBox="0 0 44 24" className="h-7 w-12" aria-hidden="true">
      <rect x="1.5" y="2.5" width="36" height="19" fill="var(--color-base-100)" stroke="var(--color-keyline)" strokeWidth="2" />
      <rect x="38" y="8" width="5" height="8" fill="var(--color-keyline)" />
      <rect x="5" y="6" width="17" height="12" fill="var(--color-accent)" />
      <path d="M28 5l-5 8h4l-1 6 6-8h-4z" fill="var(--color-primary)" />
    </svg>
  )
}

/** The coin: a star in a ring, as in the concept. */
export function CoinIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" fill="var(--color-primary)" stroke="var(--color-primary-content)" strokeWidth="1.5" />
      <path d="M10 4.8l1.5 3.3 3.6.4-2.7 2.4.8 3.5L10 12.6l-3.2 1.8.8-3.5-2.7-2.4 3.6-.4z" fill="var(--color-primary-content)" />
    </svg>
  )
}

/** A cog: what jobs and good medals on tour pay, and what makes gadgets better. */
export function CogIcon({ className = 'size-5 text-medal-silver' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      {[0, 45, 90, 135, 180, 225, 270, 315].map(turn => <rect key={turn} x="8.2" y="1" width="3.6" height="4" fill="currentColor" transform={`rotate(${turn} 10 10)`} />)}
      <circle cx="10" cy="10" r="4.5" fill="none" stroke="currentColor" strokeWidth="3.8" />
    </svg>
  )
}

export function TrophyIcon() {
  return (
    <Line>
      <path d="M7 4h10v6a5 5 0 0 1-10 0z" />
      <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.3 11M17 6h3v1.5a3.5 3.5 0 0 1-3.3 3.5M12 15v4M8 20h8" />
    </Line>
  )
}

const MEDAL_FILL = { 1: 'fill-medal-bronze', 2: 'fill-medal-silver', 3: 'fill-medal-gold' } as const

/** A medal on its ribbon, or an empty ring for one still to win. */
export function MedalIcon({ medal, className = 'size-6' }: { medal: Medal | null, className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {medal
        ? (
            <>
              <path d="M7 1h4l2 7H9zM17 1h-4l-2 7h4z" className="fill-construction" />
              <circle cx="12" cy="15" r="7.5" className={`${MEDAL_FILL[medal]} stroke-base-100`} strokeWidth="1.5" />
              <path d="M12 10.8l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" className="fill-base-100" />
            </>
          )
        : <circle cx="12" cy="13" r="7.5" fill="none" className="stroke-construction" strokeWidth="1.8" strokeDasharray="3 2.5" />}
    </svg>
  )
}
