import type { lanternGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { Holder } from './pane'
import { lanternGame as game } from '@ld/little-fixing-core'
import { addLight, byPixel, dotAt, paintGlow, rgbOf } from '../../kit/glow'
import { oval } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter } from '../../paint'
import { holderRoom, lanternHolder, paintLitPane, plainPane, SPILLS } from './pane'

/** Wren’s bench, just after five in October: the lantern as big as there is room for, with the last of the light behind it. */

const { ACROSS } = game

export interface BenchPlan {
  width: number
  height: number
  /** The pane’s top left corner, and how many pixels there are to a square. */
  x: number
  y: number
  size: number
}

/** Room at each side for the light to go. */
const ROUND = 11
/** How much of the picture the bench is. */
const BENCH = 13

export function planBench(width: number, height: number): BenchPlan {
  const fits = (size: number) => {
    const { side, top, bottom } = holderRoom(size)
    return ACROSS * size + side * 2 + ROUND * 2 <= width && ACROSS * size + top + bottom + BENCH - 3 <= height
  }
  let size = 5
  while (size < 24 && fits(size + 1))
    size++
  const { top, bottom } = holderRoom(size)
  const wide = ACROSS * size
  // It stands on the bench, and is only as high up as it has to be.
  return { width, height, size, x: Math.round((width - wide) / 2), y: Math.max(top, height - BENCH - bottom - wide + 2) }
}

/** Which square is here, or null when it is off the pane. A finger just off the edge still means the edge. */
export function squareAt({ x, y, size }: BenchPlan, at: { x: number, y: number }): number | null {
  const [across, down] = [Math.floor((at.x - x) / size), Math.floor((at.y - y) / size)]
  if (across < -1 || down < -1 || across > ACROSS || down > ACROSS)
    return null
  const inside = (place: number) => Math.min(ACROSS - 1, Math.max(0, place))
  return inside(down) * ACROSS + inside(across)
}

const DUSK = ['#2A2050', '#3E2C66', '#5C3C78', '#8A5080', '#C06C78', '#E8946C'].map(rgbOf)

/** Everything behind the lantern: the sky, the hedge, sheds with their lamps lit, and the bench. */
function paintBehind({ width, height }: BenchPlan): HTMLCanvasElement {
  const ground = height - BENCH
  const horizon = Math.round(ground * 0.8)
  const sky = byPixel(width, ground, (x, y) => {
    const level = Math.max(0, Math.min(DUSK.length - 1, Math.floor(y / horizon * DUSK.length - 0.5 + dotAt(x, y))))
    return [...DUSK[level]!, 255] as [number, number, number, number]
  })
  return picture(width, height, (brush) => {
    brush.drawImage(sky, 0, 0)
    for (let star = 0; star < width / 6; star++) {
      const [x, y] = [Math.floor(scatter(star, 1, 71) * width), Math.floor(scatter(star, 2, 71) ** 1.6 * horizon * 0.6)]
      box(brush, scatter(star, 3, 71) > 0.6 ? CREAM : '#B9A6D8', x, y, 1, 1)
    }
    // Treetops, then the hedge, then the grass.
    for (let tree = -1; tree * 26 < width; tree++) {
      const [x, tall] = [tree * 26 + Math.floor(scatter(tree, 0, 72) * 12), 26 + Math.floor(scatter(tree, 1, 72) * 16)]
      oval(brush, '#3A2450', x, horizon - tall, 26, tall + 6)
      box(brush, '#3A2450', x + 11, horizon - 6, 4, 10)
    }
    box(brush, '#22183C', 0, horizon - 8, width, height)
    for (let x = 0; x < width; x += 5)
      box(brush, '#22183C', x, horizon - 9 - Math.floor(scatter(x, 0, 73) * 3), 5, 3)
    box(brush, '#1C2438', 0, horizon + 4, width, height)
    // Fitz’s shed, and Joyce’s, with somebody in.
    for (const [x, colour] of [[Math.round(width * 0.04), '#FFC860'], [Math.round(width * 0.86), '#FF9E58']] as const) {
      box(brush, '#1A1230', x, horizon - 14, 18, 18)
      box(brush, '#120C24', x - 2, horizon - 17, 22, 4)
      box(brush, colour, x + 6, horizon - 8, 6, 6)
      box(brush, '#1A1230', x + 8, horizon - 8, 1, 6)
      addLight(brush, paintGlow(14, 11, colour, 0.4), x + 9, horizon - 5)
    }
    outlined(brush, '#7A4A33', -2, ground, width + 4, BENCH + 4)
    box(brush, '#9C6242', 0, ground + 1, width, 2)
    for (let x = 9; x < width; x += 31)
      box(brush, '#5B3426', x, ground + 3, 1, BENCH)
  })
}

/** A pencil on a string, for the list, and somebody’s mug. */
function onTheBench(brush: Brush, { width, height }: BenchPlan) {
  const ground = height - BENCH
  if (width < 150)
    return
  outlined(brush, '#4F8FCB', 6, ground - 6, 10, 10)
  box(brush, '#7DB2E0', 7, ground - 5, 2, 7)
  box(brush, PLUM, 16, ground - 3, 3, 1)
  box(brush, PLUM, 18, ground - 3, 1, 4)
  box(brush, PLUM, 16, ground, 3, 1)
  outlined(brush, '#FFF3DC', width - 25, ground + 2, 18, 6)
  box(brush, '#F2B53A', width - 22, ground + 1, 13, 3)
  box(brush, CORAL, width - 10, ground + 1, 2, 3)
}

export interface BenchShown {
  lantern: lanternGame.Lantern
  holder: Holder
  /** How far up the lamp is, from 0 to 1. */
  lamp: number
  /** The square the light corners are round, or null once it is lit. */
  at: number | null
  /** Seconds, for a lamp that breathes. Always nought with things calm. */
  clock: number
}

/** How far up the lamp goes and down again, on its own, and how slowly: once in four seconds, and never enough to call a flicker. */
const breath = (clock: number) => 1 - 0.035 * (1 - Math.cos(clock * Math.PI / 2))

export function createBenchPainter(plan: BenchPlan) {
  const behind = paintBehind(plan)
  const { x, y, size, width, height } = plan
  const wide = ACROSS * size
  const spill = paintGlow(Math.round(wide * 0.95), Math.round(wide * 0.95), SPILLS.amber, 0.62)
  let pane = { of: '', at: null as HTMLCanvasElement | null }

  /** Worked out again only when it would look different. */
  function lit(lantern: string, lamp: number): HTMLCanvasElement {
    const level = Math.round(lamp * 40) / 40
    const of = `${lantern} ${level}`
    if (pane.of !== of || !pane.at)
      pane = { of, at: paintLitPane(lantern, size, 'amber', level) }
    return pane.at!
  }

  return (brush: Brush, { lantern, holder, lamp, at, clock }: BenchShown) => {
    brush.drawImage(behind, 0, 0)
    onTheBench(brush, plan)
    if (lamp > 0) {
      // It is the brightest thing for miles, so everything else gets darker.
      brush.globalAlpha = lamp * 0.45
      box(brush, '#140C2A', 0, 0, width, height)
      brush.globalAlpha = 1
      addLight(brush, spill, x + wide / 2, y + wide * 0.54, lamp * breath(clock))
    }
    lanternHolder(brush, x, y, size, holder)
    if (lamp > 0)
      brush.drawImage(lit(lantern, lamp * breath(clock)), x, y)
    else
      plainPane(brush, lantern, x, y, size)
    if (lamp > 0)
      addLight(brush, spill, x + wide / 2, y + wide * 0.54, lamp * 0.16)
    if (at !== null)
      corners(brush, x + at % ACROSS * size, y + Math.floor(at / ACROSS) * size, size)
  }
}

/** Four corners round a square, dark outside and light inside, so that they show on thick and on thin. */
function corners(brush: Brush, x: number, y: number, size: number) {
  const arm = Math.max(2, Math.floor(size / 3))
  for (const [colour, out] of [[PLUM, 1], ['#FFF8EA', 0]] as const) {
    const [left, top, right, bottom] = [x - out, y - out, x + size + out, y + size + out]
    const long = arm + out
    for (const [cornerX, cornerY] of [[left, top], [right - long, top], [left, bottom - 1], [right - long, bottom - 1]] as const)
      box(brush, colour, cornerX, cornerY, long, 1)
    for (const [cornerX, cornerY] of [[left, top], [right - 1, top], [left, bottom - long], [right - 1, bottom - long]] as const)
      box(brush, colour, cornerX, cornerY, 1, long)
  }
}
