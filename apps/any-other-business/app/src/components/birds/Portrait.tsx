import type { RegularId } from '@ld/any-other-business-core'
import { regular } from '@ld/any-other-business-core'
import { BIRDS } from './birds'

interface PortraitProps {
  id: RegularId
  className?: string
  /** `card`: head and shoulders, filling a motion card. `whole`: all of them, for a small picture. */
  crop?: 'card' | 'whole'
  /** Leave out the name where it is written next to the picture already. */
  isNamed?: boolean
}

const CROPS = { card: '0 6 312 256', whole: '29 0 262 262' }

/** One of the regulars, looking as if they have been waiting. */
export function Portrait({ id, className = '', crop = 'card', isNamed = false }: PortraitProps) {
  const Bird = BIRDS[id]
  const label = isNamed ? { 'role': 'img', 'aria-label': regular(id).name } : { 'aria-hidden': true }
  return (
    <svg viewBox={CROPS[crop]} className={`block ${className}`} preserveAspectRatio="xMidYMin slice" {...label}>
      <Bird />
    </svg>
  )
}
