import type { ReactNode } from 'react'

export type Power = 'gas' | 'hydro' | 'imports' | 'wind' | 'nuclear'

const DRAWINGS: Record<Power, ReactNode> = {
  gas: <path d="M30 8Q50 28 42 43Q30 55 18 43Q12 31 23 25Q29 20 30 8Z" className="fill-filament" />,
  hydro: <path d="M30 8Q48 32 42 43Q30 55 18 43Q12 32 30 8Z" className="fill-reservoir" />,
  imports: (
    <>
      <path d="M8 38H52L46 50H14Z" className="fill-white" />
      <rect x="18" y="24" width="10" height="13" className="fill-filament" />
      <rect x="31" y="24" width="10" height="13" className="fill-reservoir" />
    </>
  ),
  wind: (
    <>
      <path d="M30 28V54" className="stroke-white" strokeWidth="5" strokeLinecap="round" />
      <path d="M30 28L26 8Q31 4 33 9ZM30 28L49 34Q51 40 45 39ZM30 28L16 43Q10 42 13 36Z" className="fill-reservoir" />
      <circle cx="30" cy="28" r="4" className="fill-white" />
    </>
  ),
  nuclear: (
    <>
      <path d="M16 50Q24 30 18 12H42Q36 30 44 50Z" className="fill-white" />
      <path d="M24 8q4 -6 12 -2" className="fill-none stroke-white" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
}

/** One of the five kinds of power, on its navy circle. Decorative: its name is always beside it. */
export function PowerPicture({ power }: { power: Power }) {
  return (
    <span aria-hidden="true" className="flex h-[4.125rem] w-[4.125rem] shrink-0 items-center justify-center rounded-full bg-night">
      <svg viewBox="0 0 60 60" width="52" height="52">{DRAWINGS[power]}</svg>
    </span>
  )
}
