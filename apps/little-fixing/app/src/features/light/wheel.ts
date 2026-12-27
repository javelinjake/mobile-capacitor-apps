import type { Sign } from '@ld/little-fixing-core'
import { onRing, RINGS } from '@ld/little-fixing-core'

/**
 * Half a wheel, in units across it: the first flash is the ring nearest the middle, and each one after it is a ring further
 * out. Short goes to the left of where you are, and long to the right.
 */
export const WHEEL = { wide: 320, tall: 164, middle: 160, foot: 160 }
const FIRST_RING = 26
const RING = 33

export interface Seat {
  signs: Sign[]
  letter: string | null
  /** Its outline, and where its letter goes. */
  path: string
  x: number
  y: number
}

function pointAt(out: number, along: number): [x: number, y: number] {
  const angle = Math.PI * (1 - along)
  return [Math.round((WHEEL.middle + Math.cos(angle) * out) * 10) / 10, Math.round((WHEEL.foot - Math.sin(angle) * out) * 10) / 10]
}

function seatsOn(ring: number): Seat[] {
  const [inner, outer] = [FIRST_RING + (ring - 1) * RING, FIRST_RING + ring * RING]
  return onRing(ring).map(({ signs, letter }, place, all) => {
    const [from, to] = [place / all.length, (place + 1) / all.length]
    const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = [pointAt(inner, from), pointAt(outer, from), pointAt(outer, to), pointAt(inner, to)]
    const [x, y] = pointAt((inner + outer) / 2, (from + to) / 2)
    return { signs, letter, x, y, path: `M${ax} ${ay} L${bx} ${by} A${outer} ${outer} 0 0 1 ${cx} ${cy} L${dx} ${dy} A${inner} ${inner} 0 0 0 ${ax} ${ay} Z` }
  })
}

/** Every place there is on it, from the middle out. */
export const SEATS: Seat[] = Array.from({ length: RINGS }, (_, index) => seatsOn(index + 1)).flat()

/** Whether the way you have followed goes over it. */
export const isOnTheWay = ({ signs }: Pick<Seat, 'signs'>, followed: readonly Sign[]) => signs.length <= followed.length && signs.every((sign, index) => sign === followed[index])
/** Whether you could still get to it from there. */
export const isAhead = ({ signs }: Pick<Seat, 'signs'>, followed: readonly Sign[]) => signs.length > followed.length && followed.every((sign, index) => sign === signs[index])
