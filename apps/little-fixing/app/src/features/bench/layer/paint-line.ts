import type { LayerState } from '@ld/little-fixing-core'
import type { Bead, LinePlan } from './plan'
import type { Stuff } from '@/world/art/mat/carve'
import type { Brush } from '@/world/art/paint'
import { LAYER, layerDone } from '@ld/little-fixing-core'
import { GLINT } from '@/world/art/mat/carve'
import { BED, MAT_SHADOW, WAY } from '@/world/art/mat/paints'
import { box, picture, PLUM } from '@/world/art/paint'
import { LEAST_OVER_IT, paintNozzle, paintRail } from './paint-nozzle'
import { beadOf, bedTop, squash, stepAt, thickAt } from './plan'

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

/** How far it is from the middle of a nest to the outside of it. */
const nestSize = ({ length }: LinePlan): number => Math.round(Math.min(20, length * 0.12))

export function createLinePainter(plan: LinePlan, begin: LayerState, stuff: Stuff) {
  const bed = paintBed(plan, begin)
  const lit = begin.isShown ? paintLit(plan, begin) : null
  const { width, height, left, length } = plan

  return (brush: Brush, moment: Moment) => {
    const { state, after, result, isCalm } = moment
    const done = layerDone(state) * length
    const goes = result && !isCalm ? after * 0.04 : 0
    const tip = nozzleTop(plan, state)
    const nest = nestSize(plan)
    const at = {
      // Off to one side with what it has pulled up, so there is room for all of it.
      x: left + Math.round(done - (result === 'lost' ? Math.min(nest, isCalm ? nest : goes) : 0)),
      y: Math.round(tip - Math.min(16, goes, Math.max(0, tip - LEAST_OVER_IT))),
    }
    brush.clearRect(0, 0, width, height)
    // It is at the back, so it goes behind a high place on the bed.
    paintRail(brush, plan, at.y)
    brush.drawImage(bed, 0, 0)
    if (lit && result === null)
      brush.drawImage(lit, 0, 0)
    const gone = result === 'lost' ? (isCalm ? 1 : Math.min(1, after / PEELS)) : 0
    for (let column = Math.floor(gone * length); column < done; column++) {
      const ago = (state.line.length - stepAt(plan, column)) * STEP + after
      const ends = Math.min(column, result ? length - 1 - column : Infinity)
      paintColumn(brush, plan, state, stuff, { column, age: isCalm ? Infinity : ago, gone, ends })
    }
    if (result === null && done > 0)
      paintStrand(brush, plan, state, stuff, at, done)
    if (result === 'neat' && !isCalm)
      paintGleam(brush, plan, state, after)
    if (gone > 0)
      paintNest(brush, stuff, at.x, at.y, gone, nest)
    paintNozzle(brush, plan, at, moment)
  }
}

/** What is on its way from the nozzle to the bed. */
function paintStrand(brush: Brush, plan: LinePlan, state: LayerState, [lit]: Stuff, at: { x: number, y: number }, done: number) {
  const to = bedTop(plan, state, done) - 1
  if (to <= at.y)
    return
  box(brush, PLUM, at.x - 2, at.y, 5, to - at.y)
  box(brush, lit, at.x - 1, at.y, 3, to - at.y)
  box(brush, GLINT, at.x - 1, at.y, 1, to - at.y)
}

/** The ends of a line are round. Pixels to take off the side of it this far in. */
const ROUND = [5, 3, 2, 1, 1]
const roundOff = (ends: number, size: number): number => Math.min(ROUND[ends] ?? 0, Math.round(size * 0.3))

interface Place {
  column: number
  /** Milliseconds since it came out. */
  age: number
  /** How much of the line has come up off the bed, from 0 to 1. */
  gone: number
  /** Pixels to the nearer end. */
  ends: number
}

function paintColumn(brush: Brush, plan: LinePlan, state: LayerState, stuff: Stuff, place: Place) {
  const { scale, left, length } = plan
  const { column, age, gone, ends } = place
  const [lit, face, shade, edge] = stuff
  const thick = thickAt(plan, state, column)
  const bead = beadOf(thick)
  const x = left + column
  const right = LAYER.rightGap * scale
  const isHot = age < STAYS_HOT
  // It falls the rest of the way, and lies there like a dropped bit of string.
  const falls = bead.look === 'loose' ? Math.max(0, 1 - age / STAYS_HOT) * (thick * scale - bead.tall * right) : 0
  const lies = (Math.sin(column * 0.44) * 0.5 + 0.5) * bead.loops * right
  // The end that is coming up comes up first.
  const lift = gone > 0 ? Math.max(0, 1 - (column / length - gone) * 7) * 12 : 0
  const bottom = bedTop(plan, state, column) - Math.round(Math.max(falls, lies) + lift)
  const stands = Math.round(bead.tall * right * squash(age))
  const tall = Math.max(2, stands - roundOff(ends, stands))

  box(brush, PLUM, x, bottom - tall - 1, 1, tall + 2)
  box(brush, isHot ? lit : face, x, bottom - tall, 1, tall)
  // Light on the top of it and dark underneath, so it is round.
  const dark = Math.floor(tall * 0.24)
  box(brush, isHot ? face : shade, x, bottom - dark, 1, dark)
  box(brush, isHot ? GLINT : lit, x, bottom - tall, 1, tall > 9 ? 2 : 1)
  if (bead.look === 'squashed') {
    // Scraped along, with a burr thrown up either side of the nozzle.
    box(brush, column % 3 === 0 ? edge : shade, x, bottom - tall, 1, tall)
    if (column % 7 === 2)
      box(brush, lit, x, bottom - tall - 3, 1, 2)
  }
  if (gone === 0 || column / length - gone >= 0.06)
    paintFromAbove(brush, plan, stuff, bead, place)
}

function paintFromAbove(brush: Brush, { left, above }: LinePlan, [lit, face, shade, edge]: Stuff, bead: Bead, { column, age, ends }: Place) {
  const x = left + column
  const isHot = age < STAYS_HOT
  const spread = bead.wide * (1 + (1 - squash(age)) * 0.7)
  const lies = Math.round(Math.min(above.height - 6, above.height * 0.27 * spread))
  const wide = Math.max(2, lies - 2 * roundOff(ends, lies))
  const sways = Math.sin(column * 0.44) * bead.loops * above.height * 0.27
  const from = Math.round(above.top + (above.height - wide) / 2 + sways)
  box(brush, PLUM, x, from - 1, 1, wide + 2)
  box(brush, isHot ? lit : face, x, from, 1, wide)
  if (bead.look === 'squashed') {
    // So thin in the middle that the bed shows through, with a ridge down both sides.
    for (let down = 2; down < wide - 2; down++) {
      if ((column + down) % 2 === 0)
        box(brush, edge, x, from + down, 1, 1)
    }
  }
  const strip = Math.min(3, Math.max(1, Math.floor(wide * 0.2)))
  box(brush, isHot ? face : shade, x, from + wide - strip, 1, strip)
  box(brush, isHot ? GLINT : lit, x, from, 1, Math.min(2, strip))
}

const GLEAMS = 750
const STARS = [0.1, 0.31, 0.52, 0.74, 0.93]
const STAR_LASTS = 420

/** A light runs along it from one end to the other, and leaves a few stars. */
function paintGleam(brush: Brush, plan: LinePlan, state: LayerState, after: number) {
  const { left, length, scale, above } = plan
  const reaches = after / GLEAMS * (length + 14) - 7
  for (let column = Math.max(0, Math.floor(reaches) - 5); column < Math.min(length, reaches + 5); column++) {
    const tall = Math.max(2, Math.round(beadOf(thickAt(plan, state, column)).tall * LAYER.rightGap * scale))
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
function paintNest(brush: Brush, [lit, face, shade]: Stuff, x: number, y: number, gone: number, most: number) {
  const size = 5 + (most - 5) * gone
  const goesRound = Math.floor(420 * gone)
  // Every time round it is a little wider or narrower, and leans another way.
  const place = (index: number) => {
    const angle = index * 0.15 + Math.sin(index * 0.043)
    const out = size * (0.66 + 0.34 * Math.sin(index * 0.071))
    const leans = Math.sin(index * 0.023) * 0.95
    const [across, down] = [Math.cos(angle) * out, Math.sin(angle) * out * 0.62]
    return [Math.round(x + across - down * leans), Math.round(y + size * 0.6 + down + across * leans * 0.7)] as const
  }
  for (let index = 0; index < goesRound; index++) {
    const [across, down] = place(index)
    box(brush, PLUM, across - 1, down - 1, 4, 4)
    // The last bit is still coming, so the dark round it does not go over what is under it.
    if (index >= 3) {
      const [lastAcross, lastDown] = place(index - 3)
      box(brush, index % 24 < 11 ? face : index % 24 < 18 ? lit : shade, lastAcross, lastDown, 2, 2)
    }
  }
}
