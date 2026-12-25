import type { Brush } from '../paint'
import { paintBush, paintFruitTree, paintSunflower } from '../kit/nature'
import { paintBenchBack, paintNoticeboard, paintSignpost, paintWheelbarrow, signpostWide } from '../kit/street-things'
import { paintBeanPole } from '../kit/vegetables'
import { picture } from '../paint'
import { paintHeap } from './beds'
import { paintDrill } from './drill'
import { CLOCK, paintArch, paintClockFace } from './gates'
import { paintDeckchair, paintHive } from './hives'
import { paintButt } from './hose'
import { paintNightLight } from './marrow'
import { paintFreeBox, paintGateLamp } from './odds'
import { paintScarecrow } from './scarecrow'
import { crookLantern } from './sheds'

/**
 * The sun is always low up here, so whatever stands up lies down along the grass as well. All of it is one flat picture,
 * so two shadows that cross are no darker than one, and the place says how strong it is.
 */

/** How far along and down the ground the shadow of one pixel of height goes. */
const LEAN = { across: 0.92, down: 0.56 }
const SHADOW = '#20123A'

/** The size of the map, and inside the hedges. */
const MAP = { width: 640, height: 512 }
const INSIDE = { left: 17, right: 623 }

/** How many canes there are, and how far apart. */
const BEANS = { poles: 10, apart: 13 }

/** The whole row of beans, 131 by 49. */
export function paintBeanRow() {
  const { poles, apart } = BEANS
  return picture(poles * apart + 1, 49, (brush) => {
    for (let pole = 0; pole < poles; pole++)
      brush.drawImage(paintBeanPole(pole), pole * apart, 0)
  })
}

/** Three sunflowers, the tall one on a box. 40 by 46. */
export function paintSunflowers() {
  return picture(40, 46, (brush) => {
    brush.drawImage(paintSunflower(1), 1, 8)
    brush.drawImage(paintSunflower(2), 26, 7)
    brush.drawImage(paintSunflower(0), 13, 2)
    brush.fillStyle = '#2A1F3D'
    brush.fillRect(12, 38, 16, 8)
    brush.fillStyle = '#C99A5B'
    brush.fillRect(13, 39, 14, 6)
    brush.fillStyle = '#8A633A'
    brush.fillRect(13, 42, 14, 1)
  })
}

/** The arch with the clock on it, 80 by 82. */
function wholeArch() {
  return picture(80, 82, (brush) => {
    brush.drawImage(paintArch(), 0, 0)
    brush.drawImage(paintClockFace('mended'), 40 - Math.ceil(CLOCK.size / 2), 2)
  })
}

/** What the signpost says, here and in the place. */
export const BOARDS = [{ words: 'High street', way: 'right' }, { words: 'Station', way: 'right' }, { words: 'Home', way: 'left' }] as const

/** Thin things, whose shadows are the shape of them: the left edge and the feet of each. */
function standing(): [thing: HTMLCanvasElement, x: number, feet: number][] {
  return [
    [wholeArch(), 280, 80],
    [paintBeanRow(), 80, 348],
    [paintSunflowers(), 212, 350],
    [paintScarecrow('broken'), 491, 272],
    [paintHive(), 441, 144],
    [paintHive(), 489, 160],
    [paintHive(), 537, 144],
    [picture(16, 34, brush => crookLantern(brush, 0, 0)), 418, 144],
    [paintDeckchair(), 558, 174],
    [paintFruitTree('apples'), 586, 207],
    [paintButt('mended'), 187, 252],
    [paintNightLight(), 356, 272],
    [paintDrill('mended'), 230, 161],
    [paintSignpost(BOARDS), 104 - signpostWide(BOARDS) / 2, 432],
    [paintBenchBack(), 303, 400],
    [paintHeap(), 367, 449],
    [paintWheelbarrow(), 428, 448],
    [paintNoticeboard(), 526, 415],
    [paintBush('white'), 14, 459],
    [paintFreeBox(), 594, 463],
    ...[41, 79, 553, 591].map((x): [HTMLCanvasElement, number, number] => [paintGateLamp(), x, 498]),
  ]
}

/** Solid things, whose shadows are only as wide as they are and as long as they are tall. */
const SOLID = [
  // Pat's greenhouse, Fitz's shed with the lean-to, and the top hedge either side of the gates.
  { x: 34, feet: 160, width: 108, tall: 44 },
  { x: 68, feet: 256, width: 124, tall: 34 },
  { x: 17, feet: 79, width: 271, tall: 14 },
  { x: 352, feet: 79, width: 271, tall: 14 },
  // Her fence, down its right hand side.
  { x: 358, feet: 262, width: 10, tall: 16 },
  // The old boards along the bottom.
  { x: 17, feet: 494, width: 26, tall: 18 },
  { x: 84, feet: 494, width: 472, tall: 18 },
  { x: 596, feet: 494, width: 27, tall: 18 },
]

/** Buildings and fences are not in their own shade: these are cut out again. */
const LIT = [
  { x: 42, y: 82, width: 92, height: 14 },
  { x: 36, y: 96, width: 104, height: 64 },
  { x: 69, y: 194, width: 119, height: 62 },
  { x: 578, y: 86, width: 45, height: 58 },
]

/** Every long shadow up here, as big as the map. */
export function paintLongShadows() {
  return picture(MAP.width, MAP.height, (brush) => {
    brush.beginPath()
    brush.rect(INSIDE.left, 79, INSIDE.right - INSIDE.left, MAP.height - 79)
    brush.clip()
    for (const [thing, x, feet] of standing())
      lay(brush, thing, x, feet)
    for (const { x, feet, width, tall } of SOLID) {
      brush.fillStyle = SHADOW
      for (let up = 0; up < tall; up++)
        brush.fillRect(x + Math.round(up * LEAN.across), feet + Math.round(up * LEAN.down), width, 1)
    }
    // The left hand hedge leans over the grass the whole way down.
    brush.fillRect(INSIDE.left, 79, 11, 416)
    for (const { x, y, width, height } of LIT)
      brush.clearRect(x, y, width, height)
    brush.globalCompositeOperation = 'source-in'
    brush.fillRect(0, 0, MAP.width, MAP.height)
  })
}

/** The shape of a thing laid out along the ground from its feet, a row at a time. */
function lay(brush: Brush, thing: HTMLCanvasElement, x: number, feet: number) {
  const { width, height } = thing
  for (let up = 0; up < height; up++)
    brush.drawImage(thing, 0, height - 1 - up, width, 1, x + Math.round(up * LEAN.across), feet + Math.round(up * LEAN.down), width, 1)
}
