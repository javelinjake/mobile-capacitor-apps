import type { LayerState } from '@ld/little-fixing-core'
import type { LinePlan } from './plan'
import type { Stuff } from '@/world/art/mat/carve'
import type { Brush } from '@/world/art/paint'
import { LAYER, layerDone } from '@ld/little-fixing-core'
import { GLINT } from '@/world/art/mat/carve'
import { BED, MAT_SHADOW, WAY } from '@/world/art/mat/paints'
import { box, picture, PLUM } from '@/world/art/paint'
import { paintNozzle } from './paint-nozzle'
import { bedTop, lookOf, spreadOf, squash, stepAt } from './plan'

/** The first layer going down, from the side with the bed cut through, and from above under that. */

/** Fresh plastic is still hot, and shines. Milliseconds. */
const STAYS_HOT = 260
/** Milliseconds for a line that never stuck to come up off the bed. */
const PEELS = 1000
const STEP = LAYER.step
const PAST_THE_ENDS = 7

/** What a line came to. Nobody ends up with a mistake out of it: a nest is laid again. */
export type Came = 'neat' | 'fine' | 'lost'

export interface Moment {
  state: LayerState
  isHeld: boolean
  /** Milliseconds since the end of the line was reached, or 0. */
  after: number
  /** What it came to, once it is all down. */
  result: Came | null
  isCalm: boolean
}

/** The bed never changes, so it is painted once. */
function paintBed(plan: LinePlan, state: LayerState): HTMLCanvasElement {
  const { width, height, left, length, under, above } = plan
  return picture(width, height, (brush) => {
    for (let column = -PAST_THE_ENDS; column < length + PAST_THE_ENDS; column++) {
      const top = bedTop(plan, state, column)
      const x = left + column
      box(brush, MAT_SHADOW, x + 3, under, 1, 5)
      box(brush, PLUM, x, top, 1, under - top + 1)
      box(brush, BED.edge, x, top + 1, 1, 1)
      box(brush, BED.lit, x, top + 2, 1, 2)
      box(brush, BED.face, x, top + 4, 1, under - top - 6)
      box(brush, BED.shade, x, under - 2, 1, 2)
    }
    for (const x of [left - PAST_THE_ENDS, left + length + PAST_THE_ENDS - 1])
      box(brush, PLUM, x, bedTop(plan, state, x - left), 1, under - bedTop(plan, state, x - left))
    const wide = length + 2 * PAST_THE_ENDS
    box(brush, MAT_SHADOW, left - PAST_THE_ENDS + 3, above.top + 4, wide, above.height)
    box(brush, PLUM, left - PAST_THE_ENDS, above.top, wide, above.height)
    box(brush, BED.face, left - PAST_THE_ENDS + 1, above.top + 1, wide - 2, above.height - 2)
    box(brush, BED.lit, left - PAST_THE_ENDS + 1, above.top + 1, wide - 2, 1)
    // Lines across it, to see how straight yours is.
    for (let column = 0; column <= length; column += 16)
      box(brush, BED.shade, left + column, above.top + 2, 1, above.height - 3)
  })
}

/** Where the line ought to go: a band to stay in, and dots along the middle of it. */
function paintLit(plan: LinePlan, state: LayerState): HTMLCanvasElement {
  const { width, height, left, length, scale } = plan
  const [most, right, least] = [LAYER.rightGap + LAYER.bandEitherSide, LAYER.rightGap, LAYER.rightGap - LAYER.bandEitherSide].map(gap => Math.round(gap * scale)) as [number, number, number]
  return picture(width, height, (brush) => {
    for (let column = 0; column < length; column++) {
      const top = bedTop(plan, state, column)
      box(brush, WAY.band, left + column, top - most, 1, most - least)
      if (column % 6 < 3)
        box(brush, WAY.dots, left + column, top - right, 1, 2)
    }
  })
}

function nozzleTop({ zero, scale }: LinePlan, { nozzle }: LayerState): number {
  return Math.round(zero - nozzle * scale)
}

export function createLinePainter(plan: LinePlan, begin: LayerState, stuff: Stuff) {
  const bed = paintBed(plan, begin)
  const lit = begin.isShown ? paintLit(plan, begin) : null
  const { width, height, left, length } = plan

  return (brush: Brush, moment: Moment) => {
    const { state, after, result, isCalm } = moment
    brush.clearRect(0, 0, width, height)
    brush.drawImage(bed, 0, 0)
    if (lit && result === null)
      brush.drawImage(lit, 0, 0)
    const done = layerDone(state) * length
    const gone = result === 'lost' ? (isCalm ? 1 : Math.min(1, after / PEELS)) : 0
    for (let column = Math.floor(gone * length); column < done; column++) {
      const step = stepAt(plan, column)
      const age = isCalm ? Infinity : (state.line.length - step) * STEP + after
      paintColumn(brush, plan, state, stuff, column, state.line[step] ?? 0, age, gone)
    }
    if (result === 'neat' && !isCalm)
      paintGleam(brush, plan, state, after)
    const at = { x: left + Math.round(done), y: nozzleTop(plan, state) - (result && !isCalm ? Math.min(16, Math.round(after * 0.04)) : 0) }
    if (gone > 0)
      paintNest(brush, stuff, at.x - 4, at.y + 1, gone, plan)
    paintNozzle(brush, plan, at, moment)
  }
}

function paintColumn(brush: Brush, plan: LinePlan, state: LayerState, [lit, face, shade, edge]: Stuff, column: number, thick: number, age: number, gone: number) {
  const { left, length, scale, above } = plan
  const x = left + column
  const look = lookOf(thick)
  const isHot = age < STAYS_HOT
  const top = bedTop(plan, state, column)
  // The end that is coming up comes up first.
  const lift = gone > 0 ? Math.round(Math.max(0, 1 - (column / length - gone) * 7) * 12) : 0
  const right = LAYER.rightGap * scale
  const wave = Math.sin(column * 0.44) * 0.5 + 0.5

  let tall = Math.max(2, Math.round(thick * scale * squash(age)))
  let floats = lift
  if (look === 'loose') {
    // It falls the rest of the way, and lies there like a dropped bit of string. The higher it fell, the bigger the loops.
    const falls = Math.max(0, 1 - age / STAYS_HOT)
    tall = Math.max(3, Math.round(right * 0.32))
    const room = thick * scale - tall
    floats += Math.round(Math.max(wave * Math.min(room * 0.6, right * 0.75), falls * room))
  }
  const bottom = top - floats
  box(brush, PLUM, x, bottom - tall - 1, 1, tall + 1)
  box(brush, isHot ? lit : face, x, bottom - tall, 1, tall)
  box(brush, isHot ? GLINT : lit, x, bottom - tall, 1, 1)
  if (tall > 3)
    box(brush, isHot ? face : shade, x, bottom - 1, 1, 1)
  if (floats > 0)
    box(brush, PLUM, x, bottom, 1, 1)
  if (look === 'squashed') {
    // Scraped along, with a burr thrown up either side of the nozzle.
    box(brush, column % 3 === 0 ? edge : shade, x, bottom - tall, 1, tall)
    if (column % 7 === 2)
      box(brush, lit, x, bottom - tall - 3, 1, 2)
  }

  const middle = above.top + above.height / 2
  const most = above.height - 6
  const spread = spreadOf(thick) * (1 + (1 - squash(age)) * 0.7)
  const wide = Math.min(most, Math.max(2, Math.round(above.height * 0.27 * spread)))
  const sways = look === 'loose' ? Math.round(Math.sin(column * 0.45) * Math.min(above.height * 0.24, (thick - LAYER.rightGap) * 0.16)) : 0
  const from = Math.round(middle - wide / 2) + sways
  if (gone > 0 && column / length - gone < 0.06)
    return
  box(brush, PLUM, x, from - 1, 1, wide + 2)
  box(brush, isHot ? lit : face, x, from, 1, wide)
  if (look === 'squashed') {
    // So thin in the middle that the bed shows through, with a ridge down both sides.
    for (let down = 2; down < wide - 2; down++) {
      if ((column + down) % 2 === 0)
        box(brush, edge, x, from + down, 1, 1)
    }
  }
  box(brush, isHot ? GLINT : lit, x, from, 1, Math.min(2, Math.max(1, Math.round(wide * 0.2))))
  box(brush, shade, x, from + wide - 1, 1, 1)
}

const GLEAMS = 750
const STARS = [0.1, 0.31, 0.52, 0.74, 0.93]
const STAR_LASTS = 420

/** A light runs along it from one end to the other, and leaves a few stars. */
function paintGleam(brush: Brush, plan: LinePlan, state: LayerState, after: number) {
  const { left, length, scale, above } = plan
  const reaches = after / GLEAMS * (length + 14) - 7
  for (let column = Math.max(0, Math.floor(reaches) - 5); column < Math.min(length, reaches + 5); column++) {
    const thick = state.line[stepAt(plan, column)] ?? 0
    const tall = Math.max(2, Math.round(thick * scale))
    brush.globalAlpha = 0.85 - Math.abs(column - reaches) * 0.13
    box(brush, GLINT, left + column, bedTop(plan, state, column) - tall, 1, tall)
    box(brush, GLINT, left + column, Math.round(above.top + above.height * 0.3), 1, Math.round(above.height * 0.4))
    brush.globalAlpha = 1
  }
  STARS.forEach((place, index) => {
    const age = after - place * GLEAMS
    if (age < 0 || age > STAR_LASTS)
      return
    const size = Math.round(Math.sin(age / STAR_LASTS * Math.PI) * 4)
    const x = left + Math.round(place * length)
    const y = bedTop(plan, state, place * length) - Math.round(LAYER.rightGap * scale) - 9 - index % 2 * 6
    box(brush, GLINT, x - size, y, size * 2 + 1, 1)
    box(brush, GLINT, x, y - size, 1, size * 2 + 1)
    box(brush, WAY.dots, x, y, 1, 1)
  })
}

/** Round and round it goes. That is not a part. */
function paintNest(brush: Brush, [lit, face, shade]: Stuff, x: number, y: number, gone: number, { length }: LinePlan) {
  const size = 5 + Math.min(17, length * 0.1) * gone
  const turns = Math.floor(150 * gone)
  const place = (index: number) => [
    x + Math.round(Math.cos(index * 0.37) * size * (0.55 + 0.45 * Math.sin(index * 0.11))),
    y + Math.round(size * 0.55 + Math.sin(index * 0.41) * size * 0.62 * (0.6 + 0.4 * Math.cos(index * 0.07))),
  ] as const
  for (let index = 0; index < turns; index++) {
    const [across, down] = place(index)
    box(brush, PLUM, across - 1, down - 1, 4, 4)
  }
  for (let index = 0; index < turns; index++) {
    const [across, down] = place(index)
    box(brush, index % 9 < 4 ? face : index % 9 < 7 ? lit : shade, across, down, 2, 2)
  }
}
