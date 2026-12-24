import type { RegularId } from '@ld/any-other-business-core'
import type { ReactNode } from 'react'
import { BIRDS } from '../birds/birds'
import { Duck, RaisedWing } from '../birds/Duck'

export interface Place {
  x: number
  /** Where its feet are. */
  y: number
  scale?: number
  /** Facing right instead of left. */
  isFlipped?: boolean
}

/** Puts something in a picture. Everything is drawn standing on 0, 0, so `x` and `y` are where it stands. */
export function At({ x, y, scale = 1, isFlipped = false, children }: Place & { children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) scale(${isFlipped ? -scale : scale} ${scale})`}>{children}</g>
}

/** Birds are drawn with their feet here. */
const BIRD_FEET = 'translate(-168 -262)'

/** One of the regulars, with anything extra they are wearing or holding. */
export function Bird({ who, children, ...place }: Place & { who: RegularId, children?: ReactNode }) {
  const Drawing = BIRDS[who]
  return (
    <At {...place}>
      <g transform={BIRD_FEET}>
        <Drawing />
        {children}
      </g>
    </At>
  )
}

/** Any duck, voting or not. */
export function AnyDuck({ isVoting = false, children, ...place }: Place & { isVoting?: boolean, children?: ReactNode }) {
  return (
    <At {...place}>
      <g transform={BIRD_FEET}>
        {isVoting ? <RaisedWing /> : null}
        <Duck />
        {children}
      </g>
    </At>
  )
}
