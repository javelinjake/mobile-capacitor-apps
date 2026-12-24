import type { ColourId } from '@ld/one-lap-core'
import { colourOf, GOLD_WING } from '@ld/one-lap-core'

/** The car from above, nose up. */
export function CarPicture({ colour, hasGoldWing = false, className = '', label }: { colour: ColourId, hasGoldWing?: boolean, className?: string, label?: string }) {
  const { body, trim } = colourOf(colour)
  return (
    <svg viewBox="-15 -25 30 50" className={`block ${className}`} {...(label ? { 'role': 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <path d="M-11 -13h5v9h-5zM6 -13h5v9h-5zM-12 7h6v11h-6zM6 7h6v11h-6z" className="fill-tyre" />
      <path d="M-3 -22H3L6 2V18H-6V2Z" fill={body} />
      <path d="M-10 -22H10V-18H-10Z" fill={trim} />
      <path d="M-9 16H9V21H-9Z" fill={hasGoldWing ? GOLD_WING : trim} stroke={hasGoldWing ? 'currentColor' : 'none'} strokeWidth="0.8" />
      <circle r="3" cy="2" className="fill-tarmac" />
    </svg>
  )
}
