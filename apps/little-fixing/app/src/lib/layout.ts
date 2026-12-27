import type { Screen, View } from '@ld/little-fixing-core'
import { HANDHELD, viewFor } from '@ld/little-fixing-core'

export interface Box { left: number, top: number, width: number, height: number }

/** Where things go, in points. What is not here is laid out by the page itself. */
export interface Layout {
  view: View
  /** From one side of the screen to the other. */
  width: number
  village: Box
  /** Upright: the plum frame round the village. */
  frame: Box
  /** Sideways: how far the buttons keep from each end, for the camera and for a thumb to reach round. */
  edge: { left: number, right: number, bottom: number }
  /** Sideways: how wide a thing between the two thumbs can be, and how far up it sits. */
  middle: number
  low: number
  /** How far both sets of buttons shrink so they fit side by side. 1 unless the screen is narrow. */
  fit: number
}

/** The box round the arrows, and the one round A and B. */
export const PAD = 162
export const PAIR = 174

/** An arrow is 54 points, and nothing you press is ever under 44. */
export const LEAST_SCALE = 44 / 54

/** Sideways: how much of the village round a set of buttons goes quiet, for a thumb that misses them. */
const QUIET = 32

/** Sideways: how far down from the phone's own clock and battery the Controls button is, and how much is quiet round it with "Just tap". */
export const CONTROLS_TOP = 10
const JUST_TAP = 8

/** Where Android and iPadOS start to call a screen large, and stop letting an app choose which way up it goes. */
const LARGE = 600

const MOST_ABOVE = 8
const NARROW = 700

export function layoutFor(screen: Screen): Layout {
  const { width, height, density, safe } = screen
  const view = viewFor(screen)
  const village = { width: view.width * view.scale, height: view.height * view.scale }
  // On a whole device pixel, or the first and last column of the art come out thin.
  const snap = (points: number) => Math.round(points * density) / density

  if (view.shape === 'sideways') {
    const least = width < NARROW ? 24 : 54
    const edge = { left: Math.max(least, safe.left), right: Math.max(least, safe.right), bottom: Math.max(22, safe.bottom) }
    const between = width - 2 * (Math.max(edge.left, edge.right) + PAIR)
    return {
      view,
      width,
      village: { left: 0, top: 0, ...village },
      frame: { left: 0, top: 0, ...village },
      edge,
      middle: Math.max(240, Math.min(368, between)),
      // In half of a split screen there is nothing between the thumbs, so it goes above them.
      low: between < 160 ? edge.bottom + PAD + 8 : Math.max(14, edge.bottom - 6),
      fit: fitOf(width - edge.left - edge.right),
    }
  }

  const { top, bottom, buttons, controls, nameplate } = HANDHELD
  const needed = top + village.height + bottom + buttons + controls + (view.nameplate ? nameplate : 0)
  const spare = height - safe.top - safe.bottom - needed
  const left = snap(safe.left + (width - safe.left - safe.right - village.width) / 2)
  const frameTop = snap(safe.top + Math.max(0, Math.min(MOST_ABOVE, spare / 2)))
  const edge = { left: Math.max(18, safe.left), right: Math.max(16, safe.right), bottom: safe.bottom }
  return {
    view,
    width,
    village: { left, top: snap(frameTop + top), ...village },
    frame: { left: left - 10, top: frameTop, width: village.width + 20, height: top + village.height + bottom },
    edge,
    middle: village.width,
    low: 0,
    fit: fitOf(width - edge.left - edge.right),
  }
}

/**
 * How much larger or smaller the buttons are drawn: the size you chose, on a screen this narrow. Sideways a larger one stops
 * where the two sets would meet, or in half of a split screen B and its quiet corner lie over the arrow next to them.
 */
export function drawnAt({ fit, view, width, edge }: Layout, scale: number): number {
  const most = view.shape === 'sideways' ? (width - edge.left - edge.right) / (PAD + PAIR) : Number.POSITIVE_INFINITY
  return Math.max(LEAST_SCALE, Math.min(most, scale * fit))
}

/**
 * Sideways the buttons lie over the village, so each set has a corner of the screen to itself: 32 points round it, and on
 * to the side and the bottom of the screen. Each box is in its own buttons' points, from their top left, because it is
 * drawn with them and grows with them.
 */
export function quietCorners(layout: Layout, scale: number, isSwapped: boolean): { walk: Box, press: Box } {
  const { edge, width } = layout
  const drawn = drawnAt(layout, scale)
  // In half of a split screen the two sets nearly touch, and their corners meet half way.
  const between = width - edge.left - edge.right - (PAD + PAIR) * drawn
  const inner = Math.min(QUIET, between / 2)
  const corner = (side: 'left' | 'right', across: number): Box => {
    const [left, right] = side === 'left' ? [edge.left, inner] : [inner, edge.right]
    return { left: -left / drawn, top: -QUIET / drawn, width: across + (left + right) / drawn, height: PAD + (QUIET + edge.bottom) / drawn }
  }
  return isSwapped
    ? { walk: corner('right', PAD), press: corner('left', PAIR) }
    : { walk: corner('left', PAD), press: corner('right', PAIR) }
}

/**
 * The Controls button is up in the other corner, and a thumb misses it as well. The same ground is kept round it, out to the
 * top and the side, as how far past the button it goes. With "Just tap" it is only a little: whatever is under it has to be
 * tapped to be got to.
 */
export function roundControls({ edge }: Layout, safeTop: number, isJustTap: boolean): { top: number, right: number, bottom: number, left: number } {
  if (isJustTap)
    return { top: -JUST_TAP, right: -JUST_TAP, bottom: -JUST_TAP, left: -JUST_TAP }
  return { top: -(safeTop + CONTROLS_TOP), right: -edge.right, bottom: -QUIET, left: -QUIET }
}

/** Whether this is a phone, by its smaller side, whichever way up it is. A tablet keeps turning whatever an app asks. */
export function canLockWayUp({ width, height }: { width: number, height: number }): boolean {
  return Math.min(width, height) < LARGE
}

function fitOf(room: number): number {
  return Math.min(1, room / (PAD + PAIR))
}
