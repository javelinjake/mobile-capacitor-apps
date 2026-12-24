import type { Picture } from '@ld/half-time-core'
import type { ReactNode } from 'react'

/** What is navy on a white card is drawn in the colour of the words, so it turns white on the navy ones. */
const DRAWINGS: Record<Picture, ReactNode> = {
  house: (
    <>
      <path d="M12 30L30 14L48 30V50H12Z" fill="currentColor" />
      <rect x="25" y="34" width="10" height="16" className="fill-filament" />
    </>
  ),
  telly: (
    <>
      <rect x="9" y="16" width="42" height="30" rx="5" fill="currentColor" />
      <rect x="14" y="21" width="32" height="20" rx="2" className="fill-filament" />
      <path d="M22 52H38M22 8l8 8 8-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" fill="none" />
    </>
  ),
  cup: (
    <>
      <path d="M18 10H42V24Q42 38 30 38Q18 38 18 24Z" className="fill-filament" />
      <path d="M18 14H10Q10 27 20 28M42 14H50Q50 27 40 28" className="fill-none stroke-filament" strokeWidth="5" />
      <path d="M26 37H34V46H26Z" className="fill-filament" />
      <rect x="18" y="45" width="24" height="8" rx="2" fill="currentColor" />
    </>
  ),
  windmill: (
    <>
      <path d="M30 28V54" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M30 28L26 8Q31 4 33 9ZM30 28L49 34Q51 40 45 39ZM30 28L16 43Q10 42 13 36Z" className="fill-alarm" />
      <circle cx="30" cy="28" r="4" fill="currentColor" />
    </>
  ),
  sun: (
    <>
      <circle cx="30" cy="30" r="13" className="fill-filament" />
      <path d="M30 6v6M30 48v6M6 30h6M48 30h6M13 13l4 4M43 43l4 4M47 13l-4 4M17 43l-4 4" className="stroke-filament" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  pudding: (
    <>
      <path d="M12 36Q12 18 30 18Q48 18 48 36Q48 48 30 48Q12 48 12 36Z" className="fill-pudding" />
      <path d="M13 32Q16 17 30 17Q44 17 47 32Q42 39 37 32Q32 41 27 33Q20 40 13 32Z" className="fill-white" />
      <path d="M30 16Q22 6 18 13Q22 18 30 16Q38 6 42 13Q38 18 30 16Z" className="fill-steady" />
      <circle cx="30" cy="14" r="4" className="fill-alarm" />
    </>
  ),
  snowflake: <path d="M30 8V52M11 19L49 41M49 19L11 41M24 12l6 6 6-6M24 48l6-6 6 6" className="fill-none stroke-reservoir" strokeWidth="5" strokeLinecap="round" />,
  plug: (
    <>
      <path d="M20 8V20M40 8V20M30 42V54" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <path d="M13 20H47V30Q47 42 30 42Q13 42 13 30Z" className="fill-alarm" />
    </>
  ),
  crown: (
    <>
      <path d="M10 44L8 18L21 29L30 12L39 29L52 18L50 44Z" className="fill-filament" />
      <rect x="10" y="44" width="40" height="7" rx="2" className="fill-alarm" />
    </>
  ),
  storm: (
    <>
      <path d="M16 34Q6 32 9 23Q12 16 20 18Q24 8 35 11Q44 14 43 22Q53 22 52 30Q50 36 42 35Z" className="fill-reservoir" />
      <path d="M32 30L22 44H30L26 55L40 39H32Z" className="fill-filament" />
    </>
  ),
  clock: (
    <>
      <circle cx="30" cy="30" r="21" className="fill-white" stroke="currentColor" strokeWidth="6" />
      <path d="M30 18V30L21 35" className="fill-none stroke-alarm" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  firework: (
    <>
      <path d="M30 6V16M30 44V54M6 30H16M44 30H54" className="stroke-alarm" strokeWidth="5" strokeLinecap="round" />
      <path d="M13 13L20 20M40 40L47 47M47 13L40 20M20 40L13 47" className="stroke-filament" strokeWidth="5" strokeLinecap="round" />
      <circle cx="30" cy="30" r="6" className="fill-reservoir" />
    </>
  ),
}

/** The picture on a day's card. Decorative: the day's name is always beside it. */
export function DayPicture({ picture, className = '', ...place }: { picture: Picture, className?: string, x?: number, y?: number, width?: number, height?: number }) {
  return <svg viewBox="0 0 60 60" aria-hidden="true" className={`shrink-0 ${className}`} {...place}>{DRAWINGS[picture]}</svg>
}
