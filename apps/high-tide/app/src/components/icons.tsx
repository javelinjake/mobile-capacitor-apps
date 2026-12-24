import type { ReactNode } from 'react'

/** Every small picture that is not on the beach. Each is decorative: the words beside it, or the button's name, say it. */
function Line({ children, size = 24 }: { children: ReactNode, size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
  )
}

export const PauseIcon = () => <Line><path d="M9 5v14M15 5v14" /></Line>
export const BackIcon = () => <Line><path d="M15 5l-7 7 7 7" /></Line>
export const OnIcon = () => <Line><path d="M9 5l7 7-7 7" /></Line>
export const TickIcon = () => <Line><path d="M4 13l5 5L20 7" /></Line>
export const LockIcon = () => <Line size={18}><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" strokeWidth="2.6" /></Line>

export function PlayIcon() {
  return <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M7 4.5V19.5L20 12Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
}

const STAR = 'M24 2C27 13 30 17 45 18C34 25 33 29 37 43C27 36 21 36 11 43C15 29 14 25 3 18C18 17 21 13 24 2Z'

export type StarLook = 'won' | 'dim' | 'plain' | 'faint'
const STAR_LOOKS: Record<StarLook, string> = {
  won: 'fill-go stroke-star-edge',
  dim: 'fill-star-off stroke-star-off',
  plain: 'fill-star-edge stroke-star-edge',
  faint: 'fill-star-edge/25 stroke-transparent',
}

export function StarIcon({ look, size }: { look: StarLook, size: number }) {
  return <svg viewBox="0 0 48 46" width={size} height={size * 46 / 48} aria-hidden="true" className={STAR_LOOKS[look]} strokeWidth="3" strokeLinejoin="round"><path d={STAR} /></svg>
}

const SPADE = { apart: 15, height: 32 }

/** The scoops as spades in a row: yellow for the ones still to use. */
export function Spades({ left, of }: { left: number, of: number }) {
  return (
    <svg viewBox={`0 0 ${of * SPADE.apart} ${SPADE.height}`} width={of * SPADE.apart} height={SPADE.height} aria-hidden="true" className="max-w-full">
      {Array.from({ length: of }, (_, index) => (
        <g key={index} transform={`translate(${index * SPADE.apart + 7.5} 3)`} className={index < left ? 'fill-go stroke-go' : 'fill-scoop-used stroke-scoop-used'}>
          <path d="M0 0V13M-4 0H4" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M-6 13H6V20Q6 27 0 28Q-6 27 -6 20Z" stroke="none" />
        </g>
      ))}
    </svg>
  )
}

/** The hand that shows how, on the first beach. */
export function HandIcon() {
  return (
    <svg viewBox="-24 -4 98 102" width="74" height="78" aria-hidden="true">
      <path d="M0 0C-14 -4 -18 12 -8 20L6 40C-6 30 -24 34 -20 46L16 84C30 96 60 92 66 72L70 40C70 28 60 24 56 32C56 20 44 16 40 26C38 14 26 14 24 24Z" className="fill-white stroke-ink" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  )
}
