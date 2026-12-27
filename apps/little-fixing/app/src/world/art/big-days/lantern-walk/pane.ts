import type { lanternGame } from '@ld/little-fixing-core'
import type { Rgb } from '../../kit/glow'
import type { Brush } from '../../paint'
import { lanternGame as game } from '@ld/little-fixing-core'
import { byPixel, dotAt, rgbOf } from '../../kit/glow'
import { box, CORAL, outlined, PLUM } from '../../paint'

/**
 * The pane in a lantern, unlit and lit. Unlit it is pale plastic with a pattern in it that you have to look for. Lit, it is
 * worked out a pixel at a time, the way it really goes: the lamp is in the middle, thin plastic lets it through, thick
 * plastic keeps most of it, and some always gets round the edges from next door. That is what makes anybody’s look nice.
 */

type Tint = lanternGame.Tint
type Lantern = lanternGame.Lantern

const { ACROSS, thicknessAt } = game

/** From a pane as thick as they come, in a corner, to a thin one in front of the lamp. */
const RAMPS: Record<Tint, readonly Rgb[]> = {
  amber: ramp('#2B1230', '#4B1B38', '#7A2A34', '#A8432E', '#D26A2C', '#EE9838', '#FFC458', '#FFE394', '#FFF8DC'),
  rose: ramp('#2B1238', '#4E1B4A', '#7E2A5A', '#B03E66', '#D9606E', '#F08C80', '#FFB798', '#FFDDBE', '#FFF6E6'),
  sea: ramp('#102238', '#143A4C', '#1B5C62', '#258074', '#3EA484', '#74C68E', '#AEE2A0', '#DDF4BC', '#FBFFE4'),
  sky: ramp('#141A42', '#1E2E66', '#2C4C90', '#3F74B8', '#5E9ED6', '#8CC4E8', '#BCE0F2', '#E2F2F4', '#FFFFF2'),
  violet: ramp('#20123E', '#3A1E62', '#5C3088', '#8448A8', '#AC68C2', '#CE90D4', '#E8B8E0', '#F8DCE8', '#FFF6F0'),
}
/** What spills out of each, on to everything near it. */
export const SPILLS: Record<Tint, string> = { amber: '#FF9A3C', rose: '#FF7A6E', sea: '#5CD69A', sky: '#6CB4FF', violet: '#C07CFF' }

function ramp(...colours: string[]): readonly Rgb[] {
  return colours.map(rgbOf)
}

/** How much gets through each thickness. */
const THROUGH = [1, 0.6, 0.3, 0.09]
/** How much of what you see through a square came in next door. */
const NEXT_DOOR = 0.3

/** What gets through round about each square, each a little less than the one it is nearest to. */
function spread(lantern: Lantern): number[] {
  return Array.from({ length: ACROSS * ACROSS }, (_, square) => {
    const [x, y] = [square % ACROSS, Math.floor(square / ACROSS)]
    let [sum, weights] = [0, 0]
    for (let down = -2; down <= 2; down++) {
      for (let across = -2; across <= 2; across++) {
        if (x + across < 0 || x + across >= ACROSS || y + down < 0 || y + down >= ACROSS)
          continue
        const weight = Math.exp(-(across * across + down * down) / 1.6)
        sum += weight * THROUGH[thicknessAt(lantern, square + down * ACROSS + across)]!
        weights += weight
      }
    }
    return sum / weights
  })
}

/** How brightly it comes through at each pixel, before the lamp flickers: 0 for dark and 1 for right in front of the lamp. */
function shining(lantern: Lantern, size: number): Float32Array {
  const wide = ACROSS * size
  const near = spread(lantern)
  const nearAt = (x: number, y: number) => near[Math.min(ACROSS - 1, Math.max(0, y)) * ACROSS + Math.min(ACROSS - 1, Math.max(0, x))]!
  const levels = new Float32Array(wide * wide)
  for (let y = 0; y < wide; y++) {
    for (let x = 0; x < wide; x++) {
      // Between the middles of the four nearest squares, so that next door comes in gradually.
      const [across, down] = [(x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5]
      const [left, top] = [Math.floor(across), Math.floor(down)]
      const [partX, partY] = [across - left, down - top]
      const round = (nearAt(left, top) * (1 - partX) + nearAt(left + 1, top) * partX) * (1 - partY) + (nearAt(left, top + 1) * (1 - partX) + nearAt(left + 1, top + 1) * partX) * partY
      const own = THROUGH[thicknessAt(lantern, Math.floor(y / size) * ACROSS + Math.floor(x / size))]!
      const fromLamp = Math.hypot((x + 0.5) / wide - 0.5, (y + 0.5) / wide - 0.54)
      levels[y * wide + x] = (own * (1 - NEXT_DOOR) + round * NEXT_DOOR) * (1.06 - 0.95 * fromLamp ** 1.6)
    }
  }
  return levels
}

/** The pane with the lamp on behind it, `size` pixels to a square. `lamp` is how far up it is, from 0 to 1. */
export function paintLitPane(lantern: Lantern, size: number, tint: Tint = 'amber', lamp = 1): HTMLCanvasElement {
  const levels = shining(lantern, size)
  const wide = ACROSS * size
  const colours = RAMPS[tint]
  const last = colours.length - 1
  // Dots smooth the steps where there is room for them. On a little one far off they are only noise.
  const dotted = size >= 3 ? 0.7 : 0
  return byPixel(wide, wide, (x, y) => {
    const level = levels[y * wide + x]! * lamp * last
    const [red, green, blue] = colours[Math.max(0, Math.min(last, Math.floor(level + 0.5 + (dotAt(x, y) - 0.5) * dotted)))]!
    return [red, green, blue, 255]
  })
}

/** Pale plastic in the dusk, thin to thick, and the lit and the shaded edge of a step in it. */
const PLAIN = ['#D9D3DC', '#BDB4C6', '#9C90AC', '#786C90']
const STEP_UP = 'rgba(255, 255, 255, 0.4)'
const STEP_DOWN = 'rgba(42, 31, 61, 0.35)'

/** The pane before anybody has lit it: you can feel the picture more than see it. */
export function plainPane(brush: Brush, lantern: Lantern, x: number, y: number, size: number) {
  for (let square = 0; square < ACROSS * ACROSS; square++) {
    const [left, top] = [x + square % ACROSS * size, y + Math.floor(square / ACROSS) * size]
    const thickness = thicknessAt(lantern, square)
    box(brush, PLAIN[thickness]!, left, top, size, size)
    if (size < 3)
      continue
    const isThickerThan = (other: number, isThere: boolean) => isThere && thickness > thicknessAt(lantern, other)
    if (isThickerThan(square - ACROSS, square >= ACROSS))
      box(brush, STEP_UP, left, top, size, 1)
    if (isThickerThan(square - 1, square % ACROSS > 0))
      box(brush, STEP_UP, left, top, 1, size)
    if (isThickerThan(square + ACROSS, square < ACROSS * (ACROSS - 1)))
      box(brush, STEP_DOWN, left, top + size - 1, size, 1)
    if (isThickerThan(square + 1, square % ACROSS < ACROSS - 1))
      box(brush, STEP_DOWN, left + size - 1, top, 1, size)
    // A faint seam, so that you can count along.
    box(brush, 'rgba(42, 31, 61, 0.1)', left + size - 1, top + size - 1, 1, 1)
  }
}

/** What holds the pane: one you printed, or the lamp that Arthur has lent you. */
export type Holder = 'printed' | 'guards'

const LIT = 'rgba(255, 255, 255, 0.35)'
const SHADED = 'rgba(32, 18, 58, 0.3)'
/** What a guard’s lamp is made of. */
const IRON = '#3A3458'
const BRASS = '#E9B13F'
const WIRE = '#A9B4C0'

/** How much room the holder needs round the pane, for a pane with squares this big. */
export function holderRoom(size: number) {
  const thick = Math.max(1, Math.round(size / 2.2))
  return { side: thick + 1, top: thick * 2 + Math.max(3, Math.round(size * 0.8)), bottom: thick + 2 }
}

/** Four posts, a lid and a hook. x and y are the pane’s top left corner. */
export function lanternHolder(brush: Brush, x: number, y: number, size: number, holder: Holder = 'printed', colour: string = CORAL) {
  const wide = ACROSS * size
  const { side, top, bottom } = holderRoom(size)
  const face = holder === 'printed' ? colour : IRON
  const middle = x + wide / 2
  const hook = Math.max(3, Math.round(size * 0.8))
  const lid = top - hook
  // The hook, or the guard’s big round handle.
  const across = holder === 'printed' ? Math.max(2, Math.round(size * 0.7)) : Math.round(wide * 0.36)
  const wire = Math.max(1, Math.round(size / 4))
  for (const [ink, out] of size > 2 ? [[PLUM, 1], [WIRE, 0]] as const : [[PLUM, 0]] as const) {
    box(brush, ink, middle - across - out, y - top - out, across * 2 + out * 2, wire + out * 2)
    box(brush, ink, middle - across - out, y - top, wire + out * 2, hook + 1)
    box(brush, ink, middle + across - wire - out, y - top, wire + out * 2, hook + 1)
  }
  // A lid with a step in it.
  const inset = Math.round(wide * 0.22)
  outlined(brush, face, x + inset, y - lid, wide - inset * 2, Math.ceil(lid / 2) + 1)
  outlined(brush, face, x - side, y - Math.floor(lid / 2) - 1, wide + side * 2, Math.floor(lid / 2) + 2)
  if (size > 2) {
    box(brush, LIT, x - side + 2, y - Math.floor(lid / 2), wide + side * 2 - 4, 1)
    box(brush, holder === 'guards' ? BRASS : SHADED, x - side + 1, y - 1, wide + side * 2 - 2, 1)
  }
  for (const post of [x - side, x + wide]) {
    outlined(brush, face, post, y - 1, side, wide + 2)
    if (size > 2) {
      box(brush, LIT, post + 1, y, 1, wide)
      box(brush, SHADED, post + side - 2, y, 1, wide)
    }
  }
  outlined(brush, face, x - side, y + wide, wide + side * 2, bottom)
  if (size > 2) {
    box(brush, LIT, x - side + 2, y + wide + 1, wide + side * 2 - 4, 1)
    if (holder === 'guards')
      box(brush, BRASS, x - side + 2, y + wide + bottom - 2, wide + side * 2 - 4, 1)
  }
}
