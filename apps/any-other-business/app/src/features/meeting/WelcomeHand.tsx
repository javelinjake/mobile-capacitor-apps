import { COUNCIL } from '@/components/palette'

/** Shows how it’s done, on the first motion of the first term and never again. */
export function WelcomeHand() {
  return (
    <svg viewBox="0 0 230 110" className="pointer-events-none absolute -bottom-12 left-1/2 w-[14.375rem] -translate-x-1/2" aria-hidden="true">
      <path d="M28 84H176M160 72l18 12-18 12" fill="none" stroke={COUNCIL.mustard} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <g className="welcome-hand">
        <path d="M92 62Q78 48 76 36Q78 30 86 36L90 40V14Q91 8 96 8Q101 8 101 14V30Q120 30 122 42Q122 54 116 62Z" fill={COUNCIL.white} stroke={COUNCIL.ink} strokeWidth="4" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
