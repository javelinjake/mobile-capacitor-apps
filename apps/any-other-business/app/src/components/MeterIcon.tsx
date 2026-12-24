import type { Meter } from '@ld/any-other-business-core'
import type { ReactElement } from 'react'
import { COUNCIL, PAINT } from './palette'

function People() {
  return (
    <>
      <circle cx="15" cy="15" r="7" fill={COUNCIL.white} />
      <circle cx="30" cy="16" r="6" fill={COUNCIL.haze} />
      <path d="M3 38Q4 25 15 25Q26 25 27 38Z" fill={COUNCIL.white} />
      <path d="M29 38Q29 29 26 26Q41 22 42 38Z" fill={COUNCIL.haze} />
    </>
  )
}

function Pound() {
  return (
    <>
      <circle cx="22" cy="22" r="17" fill={COUNCIL.white} />
      <path d="M28 16Q26 11 21 12Q16 14 18 20L19 25Q19 29 16 31H29M15 23H25" fill="none" stroke={COUNCIL.chamber} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

function Newspaper() {
  return (
    <>
      <path d="M5 8H33V38H9Q5 38 5 34Z" fill={COUNCIL.white} />
      <path d="M33 16H40V33Q40 38 36 38Q33 38 33 34Z" fill={COUNCIL.haze} />
      <path d="M10 14H28M10 21H18M10 27H18M10 33H18" stroke={COUNCIL.chamber} strokeWidth="3" />
      <rect x="21" y="20" width="8" height="13" fill={COUNCIL.chamber} />
    </>
  )
}

/** The small duck: a meter, and the village’s coat of arms. */
export function LittleDuck() {
  return (
    <>
      <path d="M12 20C10 34 18 40 28 38C40 36 42 26 38 20C34 26 28 24 26 20Z" fill={COUNCIL.white} />
      <circle cx="19" cy="14" r="9" fill={COUNCIL.white} />
      <path d="M11 13Q3 12 2 17Q6 21 12 18Z" fill={PAINT.bill} />
      <circle cx="16" cy="12" r="1.8" fill={COUNCIL.ink} />
    </>
  )
}

const ICONS: Record<Meter, () => ReactElement> = { residents: People, budget: Pound, echo: Newspaper, ducks: LittleDuck }

/** What each meter is about. White, for the blue it is always drawn on. The name is written underneath. */
export function MeterIcon({ meter, className = '' }: { meter: Meter, className?: string }) {
  const Drawing = ICONS[meter]
  return <svg viewBox="0 0 44 44" className={className} aria-hidden="true"><Drawing /></svg>
}
