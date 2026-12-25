import type { Look } from '@ld/two-point-two-core'
import type { Way } from './fingers'
import { isAway } from '@ld/two-point-two-core'
import { NUT_CLASSES, round } from '@/components/car/wheel-parts'
import { SCENE } from './Scene'

const { wheel, road, lift } = SCENE
/** The car is on screen for this long before it stops, and for this long after it goes. */
export const COMING = 900
export const LEAVING = 1000
/** How far it comes and goes, in the drawing's own units. */
const FAR = 1100
/** A tyre is off the side of the screen by here. */
const OFF = 420
const NUT_TURNS = 900
const SHAKE_FOR = 260

export interface Frame {
  seen: Look
  /** From the car stopping. Negative while it is still coming. */
  at: number
  /** How long since the stop was over, or undefined while it is not. */
  overFor?: number
  /** Which way each tyre was swiped. */
  ways: readonly Way[]
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const place = (x: number, y: number, turn = 0) => `translate(${round(x)} ${round(y)}) rotate(${round(turn)})`
/** Degrees a wheel this size turns through as it rolls along. */
const roll = (distance: number, radius: number) => distance / radius * 180 / Math.PI

/** How far off to the right the car still is: fast, and then all at once not. */
const comingAt = (at: number) => at >= 0 ? 0 : FAR * clamp(-at / COMING) ** 1.4
const leavingAt = (overFor: number) => -FAR * clamp(overFor / (LEAVING * 0.8)) ** 2

/** A knock that dies away, for the car landing. */
function shakeAt(since: number, size: number): number {
  return since < 0 || since > SHAKE_FOR ? 0 : size * Math.sin(since * 0.12) * (1 - since / SHAKE_FOR) ** 2
}

/**
 * Draws a stop into the scene, straight onto the page. `isStill` is “Less movement”: things fade where they are instead of
 * going anywhere, and nothing shakes.
 */
export function createDrawing(svg: SVGSVGElement, isStill: boolean) {
  const part = (name: string, inside: Element = svg) => inside.querySelector<SVGGraphicsElement>(`[data-part="${name}"]`)!
  const [shaker, car, body, jack, old, fresh, arcs] = ['shaker', 'car', 'body', 'jack', 'old', 'new', 'arcs'].map(name => part(name)) as [SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement]
  const nuts = { old: part('nut', old), new: part('nut', fresh) }

  const show = (element: SVGGraphicsElement, share: number) => element.setAttribute('opacity', String(round(share)))
  const move = (element: SVGGraphicsElement, to: string) => element.setAttribute('transform', to)

  function drawTyre({ seen: { tyre, stop }, overFor, ways }: Frame, { x, y }: Way) {
    const isNew = tyre.kind === 'new'
    const [on, other] = isNew ? [fresh, old] : [old, fresh]
    show(other, 0)
    const way = ways[isNew ? 1 : 0] ?? { x: 1, y: 0 }
    // The old one goes the way it was sent. The new one is sent in from the other side.
    const out = isStill ? 0 : (isNew ? -1 : 1) * OFF * tyre.away ** 0.8
    show(on, isStill ? 1 - tyre.away : tyre.away >= 1 ? 0 : 1)
    // With nobody holding it on, the wheel stays where it is and then has a look round.
    const loose = stop.lost && !isStill ? 90 * clamp((overFor ?? 0) / LEAVING) ** 1.5 : 0
    move(on, place(x + way.x * out + loose, y + way.y * out * 0.6, roll(way.x * out + loose, wheel.radius)))
  }

  return function draw(frame: Frame) {
    const { seen, at, overFor = 0 } = frame
    const { stop, height, nut } = seen
    const distance = isStill ? 0 : at < 0 ? comingAt(at) : leavingAt(overFor)
    const down = (1 - height) * lift
    const here = isStill ? at < 0 ? clamp(1 + at / COMING) : 1 - clamp(overFor / (LEAVING * 0.6)) : 1

    move(car, place(distance, 0))
    show(car, here)
    move(body, place(0, down))
    show(jack, stop.jackSince !== null && at >= 0 && !seen.isPenalty ? 1 : 0)
    // A car that has gone took its wheel with it, unless it did not.
    drawTyre(frame, { x: wheel.x + (stop.lost ? 0 : distance), y: stop.lost ? road - wheel.radius : wheel.y + down })
    if (isStill && !stop.lost)
      show(seen.tyre.kind === 'new' ? fresh : old, here * (1 - seen.tyre.away))

    const colour = nut.state === 'tight' || nut.state === 'loosening' || nut.state === 'green' ? 'lime' : 'pink'
    const onIt = nuts[seen.tyre.kind]
    onIt.setAttribute('class', NUT_CLASSES[colour])
    move(onIt, `rotate(${round(nut.share * NUT_TURNS * (stop.job === 'nutOff' ? -1 : 1))})`)

    const isTurning = nut.state === 'loosening' || nut.state === 'tightening'
    show(arcs, isTurning ? 1 : 0)
    move(arcs, place(wheel.x, wheel.y + down, isStill ? 0 : at * 0.9))

    const landed = isAway(stop) || stop.lost ? shakeAt(overFor, stop.lost ? 9 : 5) : shakeAt(at, 4)
    move(shaker, place(0, isStill ? 0 : landed))
  }
}
