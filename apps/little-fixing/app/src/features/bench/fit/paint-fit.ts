import type { Goes } from './shapes'
import type { Brush } from '@/world/art/paint'
import { FIT_STOPS } from '@ld/little-fixing-core'
import { carve, GLINT, shadowOf, STUFF } from '@/world/art/mat/carve'
import { DARK_GAP } from '@/world/art/mat/paints'
import { roundTone } from '@/world/art/mat/rounds'
import { PLUM } from '@/world/art/paint'

/**
 * The new part and what it goes on, end on and a great deal closer than you could ever see them. The gap between them is
 * drawn some twenty times too wide, or a tenth of a millimetre would not show at all.
 */

const PLASTIC = STUFF.red
const TEETH = 18
/** For a picture 80 art pixels from the middle to the edge. Everything is drawn in proportion. */
const FULL = 80
const THING = 44
const A_STOP = 3.2
const MARGIN = 7
/** How much bigger a hole is than a thing, and how much of that is taken off for a gap. */
const WIDER = 1.35
const NARROWER = 0.55
/** How far a wedge goes down a gap, of the way to the edge of the picture. */
const WEDGE = 0.72
const SHADOW = 0.28

export interface FitPlan {
  goes: Goes
  /** From the middle to the outside of all of it. */
  reach: number
  /** From the middle to the edge of the thing that is already there, or of the hole in it. */
  thing: number
  /** How wide the gap is at each stop. */
  gaps: readonly number[]
}

export function planFit(width: number, height: number, goes: Goes): FitPlan {
  const reach = Math.max(28, Math.min(96, Math.floor(Math.min(width, height) / 2) - MARGIN))
  const size = reach / FULL
  // Never two stops the same, however small the screen.
  const gaps = FIT_STOPS.map((_, stop) => Math.max(stop, Math.round(stop * A_STOP * size)))
  return { goes, reach, thing: Math.round(THING * size), gaps }
}

/** How far out a place is, so that every place on the outline is `radius` out. Adding to it leaves the same gap all round. */
function farOut(outline: Goes['outline'], x: number, y: number, radius: number): number {
  switch (outline) {
    case 'square': return Math.max(Math.abs(x), Math.abs(y)) + radius * 0.12
    case 'bar': return Math.max(Math.abs(x) - radius * 0.3, Math.abs(y) + radius * 0.4)
    case 'flat': return Math.max(Math.hypot(x, y), -y + radius * 0.34)
    // As narrow as makes it a gap, and as long as you like: it goes on out of the picture.
    case 'gap': return Math.abs(x) + radius * NARROWER
    case 'round': return Math.hypot(x, y)
  }
}

/** The end of whatever was already there. */
function paintThing({ goes: { stuff, outline, mark }, thing }: FitPlan): HTMLCanvasElement {
  const half = Math.ceil(thing * 1.35)
  const isRound = outline === 'round' || outline === 'flat'
  return carve(half * 2, half * 2, (left, top) => {
    const [x, y] = [left + 0.5 - half, top + 0.5 - half]
    const out = farOut(outline, x, y, thing)
    if (out > thing)
      return null
    if (isRound)
      return mark?.(x / thing, y / thing, Math.hypot(x, y) / thing) ?? roundTone(stuff, x / thing, y / thing)
    if (out > thing - 3)
      return x + y < 0 ? stuff[0] : stuff[3]
    return (left + top * 2) % 23 === 0 ? stuff[2] : stuff[1]
  }).picture
}

/** Printed, so it is made of rings, one laid inside another. */
function printed(x: number, y: number, reach: number): string {
  const ring = Math.floor(Math.hypot(x, y)) % 4
  const light = -(x * 0.45 + y * 0.9) / reach
  if (light > 0.62 && ring === 1)
    return GLINT
  if (ring === 3)
    return PLASTIC[2]
  return light > 0.18 ? PLASTIC[0] : light < -0.62 ? PLASTIC[2] : PLASTIC[1]
}

function teeth(x: number, y: number, reach: number): number {
  const turn = Math.atan2(y, x) / (Math.PI * 2) * TEETH + 0.25
  return turn - Math.floor(turn) > 0.5 ? reach * 0.89 : reach
}

/** Something solid with a hole in it. Down the hole it is dark, and its edge is plum. */
function paintRound(reach: number, tone: (x: number, y: number) => string | null): HTMLCanvasElement {
  return carve(reach * 2, reach * 2, (left, top) => tone(left + 0.5 - reach, top + 0.5 - reach)).picture
}

function paintCollar({ goes, reach, thing }: FitPlan, gap: number): HTMLCanvasElement {
  return paintRound(reach, (x, y) => {
    const out = farOut(goes.outline, x, y, thing)
    if (out <= thing + gap)
      return DARK_GAP
    if (out <= thing + gap + 1)
      return PLUM
    return Math.hypot(x, y) > (goes.isGear ? teeth(x, y, reach) : reach) ? null : printed(x, y, reach)
  })
}

/** With a hole down it, for a part that goes inside. A gap has something square to either side of it. */
function paintSocket({ goes: { stuff, outline }, reach, thing }: FitPlan): HTMLCanvasElement {
  const hole = Math.round(thing * WIDER)
  return paintRound(reach, (x, y) => {
    const out = farOut(outline, x, y, hole)
    if (out <= hole)
      return DARK_GAP
    if (out <= hole + 1)
      return PLUM
    return outline === 'gap' ? sideOf(stuff, x, y, reach) : roundTone(stuff, x / reach, y / reach)
  })
}

/** The window on one side and its frame on the other, with the light on whatever faces up or to the left. */
function sideOf(stuff: Goes['stuff'], x: number, y: number, reach: number): string {
  if (Math.min(x, y) < 3 - reach)
    return stuff[0]
  if (Math.max(x, y) > reach - 3)
    return stuff[3]
  return Math.floor(Math.abs(x) + y * 0.1 + reach) % 9 === 0 ? stuff[2] : stuff[1]
}

function paintPlug({ goes: { outline }, reach, thing }: FitPlan, gap: number): HTMLCanvasElement {
  const hole = Math.round(thing * WIDER)
  const size = hole - gap
  if (outline !== 'gap')
    return paintRound(size, (x, y) => Math.hypot(x, y) > size ? null : printed(x, y, size))
  // Printed standing up, so its lines go straight across.
  const [half, long] = [Math.round(hole * (1 - NARROWER)) - gap, Math.round(reach * WEDGE)]
  return carve(half * 2, long * 2, (left, top) => left < 2 || top < 2 ? PLASTIC[0] : left >= half * 2 - 2 || top % 4 === 3 ? PLASTIC[2] : PLASTIC[1]).picture
}

/** A small ring, beside it, once you have printed one to try. */
function paintRing(): HTMLCanvasElement {
  return paintRound(9, (x, y) => {
    const out = Math.hypot(x, y)
    return out > 9 || out < 5 ? null : printed(x, y, 9)
  })
}

/** Paints it with a gap this wide, and the loose one of the two knocked this far to one side. */
export function createFitPainter(width: number, height: number, plan: FitPlan) {
  const { goes, gaps, reach } = plan
  const isOver = goes.how === 'over'
  const still = isOver ? paintThing(plan) : paintSocket(plan)
  const drawn = new Map<number, HTMLCanvasElement>()
  const loose = (stop: number) => {
    const made = drawn.get(stop) ?? (isOver ? paintCollar(plan, gaps[stop]!) : paintPlug(plan, gaps[stop]!))
    drawn.set(stop, made)
    return made
  }
  const ring = paintRing()
  const shadow = shadowOf(isOver ? loose(0) : still)
  const [middle, down] = [Math.round(width / 2), Math.round(height / 2)]
  const put = (brush: Brush, one: HTMLCanvasElement, across = 0, drop = 0) =>
    brush.drawImage(one, middle - Math.round(one.width / 2) + across, down - Math.round(one.height / 2) + drop)

  return (brush: Brush, stop: number, nudge: number, hasRing: boolean) => {
    brush.clearRect(0, 0, width, height)
    brush.globalAlpha = SHADOW
    put(brush, shadow, 4, 5)
    brush.globalAlpha = 1
    const across = nudge * gaps[stop]!
    if (isOver) {
      put(brush, loose(stop), across)
      put(brush, still)
    }
    else {
      put(brush, still)
      put(brush, loose(stop), across)
    }
    if (hasRing)
      brush.drawImage(ring, Math.max(3, middle - reach - 12), Math.min(height, down + reach) - ring.height - 2)
  }
}
