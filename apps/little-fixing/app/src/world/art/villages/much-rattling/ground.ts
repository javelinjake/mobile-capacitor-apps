import type { Brush } from '../../paint'
import { paintSheep } from '../../hill/sheep'
import { softEdge } from '../../kit/edges'
import { fence } from '../../kit/fences'
import { grass, hillTurf, longGrass, planks } from '../../kit/ground'
import { write } from '../../kit/letters'
import { asEvergreen, dressNow, SNOW, snowNow } from '../../kit/months'
import { flowers, paintBush, paintHedge, paintPine, paintReeds, paintRock, tree } from '../../kit/nature'
import { cobbles, pavement, railway, steps } from '../../kit/roads'
import { oval, stones } from '../../kit/shapes'
import { snowAlong } from '../../kit/snow'
import { isInLeaf } from '../../kit/trees'
import { box, CREAM, outlined, picture, PLUM, scatter, shade } from '../../paint'
import { teaRoom, towerShade } from './buildings'
import { BROOK, FRONTS, LANE_PICTURE, PLATFORM, POND, WALL } from './layout'
import { viaduct } from './viaduct'

/** Much Rattling's lane and the green below it: everything that never moves, which is less than you would think. */

const { left: BEFORE, top: ABOVE, width: WIDE, height: TALL } = LANE_PICTURE
const LEFT = -BEFORE
const TOP = -ABOVE
const END = WIDE - BEFORE
const BOTTOM = TALL - ABOVE

export function paintLane() {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(BEFORE, ABOVE)
    grass(brush, LEFT, TOP, WIDE, TALL)
    behind(brush)
    viaduct(brush)
    lane(brush)
    halt(brush)
    teaRoom(brush)
    towerShade(brush)
    green(brush)
    wall(brush)
    // In front of the wall, so their tops are over it.
    tree(brush, -74, 180, 'green')
    tree(brush, 662, 178, 'lime')
    brook(brush)
    farBank(brush)
  })
}

const put = (brush: Brush, sprite: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(sprite, x, feet - sprite.height)

/** The hill the line comes out of, and what you can see of it through the arches. */
function behind(brush: Brush) {
  hillTurf(brush, LEFT, TOP, WIDE, 118)
  softEdge(brush, 'hillTurf', 'below', LEFT, TOP + 118, WIDE)
  for (const [x, y, leaves] of [[-84, -156, 'green'], [-34, -148, 'lime'], [70, -158, 'green'], [128, -150, 'green'], [250, -156, 'lime'], [292, -148, 'green'], [470, -156, 'green'], [520, -150, 'lime'], [610, -158, 'green'], [690, -150, 'green']] as const)
    tree(brush, x, y, leaves)
  // Under the arches there is a wood, a field, and some sheep who have stopped listening.
  fence(brush, 'rails', 464, 26, 80)
  put(brush, paintBush('white'), 470, 62)
  put(brush, paintSheep('looking'), 500, 66)
  flowers(brush, 464, 30, 80, 60)
  put(brush, paintPine(), 36, 52)
  put(brush, paintPine('green'), 60, 34)
  put(brush, paintBush('white'), -70, 58)
  tree(brush, 166, -22, 'lime')
  tree(brush, 606, -14, 'green')
  put(brush, paintBush('pink'), 586, 78)
  put(brush, paintBush('yellow'), 634, 86)
  fence(brush, 'rails', 128, 34, 80)
  fence(brush, 'rails', 576, 30, 80)
  put(brush, paintSheep('looking'), 588, 54)
  put(brush, paintSheep('looking'), 232, 44)
  flowers(brush, 16, 40, 80, 44)
  flowers(brush, 576, 44, 80, 40)
}

/** Slabs along the front of everything, and cobbles down the middle. */
function lane(brush: Brush) {
  pavement(brush, LEFT, FRONTS, WIDE, 24)
  cobbles(brush, LEFT, FRONTS + 24, WIDE, WALL.top - FRONTS - 24)
  box(brush, '#EFE7DB', LEFT, FRONTS + 23, WIDE, 1)
  box(brush, '#A89C8C', LEFT, FRONTS + 24, WIDE, 2)
  shade(brush, LEFT, FRONTS, WIDE, 4, 0.18)
  // A gutter, and a drain that hums.
  shade(brush, LEFT, FRONTS + 26, WIDE, 3, 0.16)
  outlined(brush, '#5A5368', 420, 126, 18, 8)
  for (let bar = 422; bar < 436; bar += 3)
    box(brush, '#2F2848', bar, 128, 1, 4)
  hopscotch(brush, 372, 146)
  // The step of the clock tower, long enough for somebody and a drum.
  shade(brush, 314, 111, 66, 4, 0.28)
  outlined(brush, '#C6BAAD', 314, 98, 66, 14)
  box(brush, '#E2D8CA', 315, 99, 64, 6)
  box(brush, '#EFE7DB', 315, 99, 64, 1)
  for (const joint of [336, 357])
    box(brush, '#A89C8C', joint, 99, 1, 12)
  // Worn, where she sits.
  box(brush, '#EFE7DB', 352, 102, 13, 2)
}

/** In chalk, one to six. The lines were straight when she started. */
function hopscotch(brush: Brush, x: number, y: number) {
  brush.globalAlpha = 0.55
  for (const [square, [across, down]] of ([[0, 6], [13, 6], [26, 0], [26, 12], [39, 6], [52, 6]] as const).entries()) {
    const left = x + across
    const top = y + down + square % 2
    for (const [lineX, lineY, wide, tall] of [[0, 0, 13, 1], [0, 11, 13, 1], [0, 0, 1, 12], [12, 0, 1, 12]] as const)
      box(brush, CREAM, left + lineX, top + lineY, wide, tall)
    write(brush, String(square + 1), left + 5, top + 4, CREAM)
  }
  brush.globalAlpha = 1
}

/** The branch line, which gives up here, and the boards you get off on to. */
function halt(brush: Brush) {
  const { left, right, top, bottom } = PLATFORM
  railway(brush, LEFT, top - 27, right - LEFT - 18)
  outlined(brush, '#7A4A33', right - 22, top - 34, 6, 26)
  outlined(brush, '#B23F3A', right - 28, top - 32, 16, 7)
  for (const stripe of [right - 25, right - 18])
    box(brush, '#FFF3DC', stripe, top - 31, 3, 5)
  planks(brush, left, top, right - left, bottom - top)
  box(brush, '#FFF3DC', left, top, right - left, 3)
  box(brush, 'rgba(32, 18, 58, 0.3)', left, bottom, right - left, 3)
  box(brush, PLUM, left, bottom - 1, right - left, 1)
  // A way down off the end.
  outlined(brush, '#A9805C', right - 1, top + 4, 5, bottom - top - 5)
  // Swept, all but the edge nobody gets off at.
  snowAlong(brush, left, top + 1, right - left, 3)
}

/** Stones along the bottom of the lane, taller on the green side. Two flights down. */
function wall(brush: Brush) {
  const { top, bottom } = WALL
  const [first, second] = WALL.steps as [number, number]
  for (const [from, to] of [[LEFT, first], [first + 32, second], [second + 32, END]] as const) {
    outlined(brush, '#7C7288', from, top, to - from, bottom - top)
    stones(brush, from + 1, top + 9, to - from - 2, bottom - top - 10, { width: 13, height: 6 }, { gap: '#7C7288', faces: ['#A9A0B0', '#A9A0B0', '#B3AAB9', '#968CA0'], light: '#BDB4C2' }, 421)
    outlined(brush, '#CAC1CC', from, top, to - from, 9)
    box(brush, '#E2DBE4', from + 1, top + 1, to - from - 2, 2)
    for (let joint = from + 22; joint < to - 8; joint += 22)
      box(brush, '#978DA0', joint, top + 1, 1, 7)
    snowAlong(brush, from + 1, top + 1, to - from - 2, 4)
    shade(brush, from, bottom, to - from, 5, 0.26)
    softEdge(brush, 'grass', 'above', from + 2, bottom + 1, to - from - 4)
  }
  for (const from of [first, second]) {
    steps(brush, from, top, 32, bottom - top)
    for (const post of [from - 6, from + 32]) {
      outlined(brush, '#CAC1CC', post, top - 6, 7, bottom - top + 6)
      box(brush, '#E2DBE4', post + 1, top - 5, 2, bottom - top + 3)
      outlined(brush, '#E2DBE4', post - 1, top - 9, 9, 6)
      snowAlong(brush, post, top - 8, 7, 2)
    }
  }
}

/** The green, with the flowers that like being shaken. */
function green(brush: Brush) {
  grass(brush, LEFT, WALL.bottom, WIDE, BOTTOM - WALL.bottom)
  flowers(brush, 20, WALL.bottom + 14, 90, 60)
  flowers(brush, 196, 246, 150, 34)
  flowers(brush, 520, WALL.bottom + 16, 110, 60)
  // The way everybody goes: down either flight of steps, and over the planks to the quiet end.
  trodden(brush, [[144, WALL.bottom + 2], [190, 246], [288, 278], [305, BROOK.top]])
  trodden(brush, [[496, WALL.bottom + 2], [494, 250], [462, 280], [330, 281], [305, BROOK.top]])
  for (const [x, feet, colour] of [[-28, 236, 'pink'], [-34, 274, 'white'], [632, 240, 'white'], [640, 276, 'blue']] as const)
    put(brush, paintBush(colour), x, feet)
  for (const [x, y, leaves] of [[-88, 246, 'lime'], [690, 236, 'green']] as const)
    tree(brush, x, y, leaves)
  pond(brush)
}

/** Worn thin by feet, from one of these to the next: bare in the middle, and blades of grass at both sides. */
function trodden(brush: Brush, by: readonly (readonly [number, number])[]) {
  const worn = new Set<string>()
  for (const [index, [toX, toY]] of by.slice(1).entries()) {
    const [fromX, fromY] = by[index]!
    const long = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY))
    for (let step = 0; step <= long; step += 2) {
      const x = Math.round(fromX + (toX - fromX) * step / long)
      const y = Math.round(fromY + (toY - fromY) * step / long)
      for (let across = -8; across <= 8; across++) {
        for (let down = -5; down <= 5; down++) {
          const far = Math.hypot(across / 8, down / 5)
          if (y + down >= WALL.bottom && scatter(x + across, y + down, 453) > far * far * 1.3)
            worn.add(`${x + across},${y + down}`)
        }
      }
    }
  }
  // In the snow it is as white as the rest, and a good deal flatter.
  // Otherwise the grass shows through it, whatever colour the month has made that.
  const [bare, blades] = snowNow() === 2 ? [SNOW.shade, SNOW.dark] : ['rgba(232, 199, 138, 0.6)', 'rgba(241, 204, 153, 0.75)']
  for (const spot of worn) {
    const [x, y] = spot.split(',').map(Number) as [number, number]
    box(brush, scatter(x, y, 455) > 0.75 ? blades : bare, x, y, 1, 1)
  }
}

function pond(brush: Brush) {
  const { x, y, width, height } = POND
  oval(brush, '#5FA952', x - 5, y - 4, width + 10, height + 10)
  oval(brush, '#C8B583', x - 2, y - 2, width + 4, height + 4)
  oval(brush, PLUM, x, y, width, height)
  oval(brush, '#3FA3C4', x + 1, y + 1, width - 2, height - 2)
  oval(brush, '#5FBBD6', x + 8, y + 4, width - 34, height - 26)
  lilies(brush, x, y)
  put(brush, paintReeds(0), x + width - 14, y + 26)
  put(brush, paintRock('small'), x - 4, y + height + 2)
}

/** Three leaves, for as long as there are leaves on anything, and one flower for as long as it is warm. */
function lilies(brush: Brush, x: number, y: number) {
  if (!isInLeaf())
    return
  asEvergreen(() => {
    for (const [padX, padY] of [[72, 34], [80, 28], [66, 39]] as const) {
      oval(brush, '#2F8A57', x + padX, y + padY, 9, 5)
      box(brush, '#7FD48E', x + padX + 2, y + padY + 1, 3, 1)
    }
  })
  if (['May', 'June', 'July', 'August'].includes(dressNow().month))
    box(brush, '#F093B4', x + 75, y + 33, 3, 2)
}

/** Where the water goes. The water is a sprite, and so is the duck. */
function brook(brush: Brush) {
  const { top, bottom, planks: over } = BROOK
  box(brush, '#C8B583', LEFT, top, WIDE, bottom - top)
  box(brush, '#A08A5E', LEFT, top + 1, WIDE, 2)
  softEdge(brush, 'grass', 'below', LEFT, top, WIDE)
  softEdge(brush, 'grass', 'above', LEFT, bottom, WIDE)
  shade(brush, over - 2, top + 2, 38, bottom - top, 0.3)
}

/** The planks, 34 by 40, which bounce. */
export function paintPlanks() {
  return picture(36, 42, (brush) => {
    for (const plank of [1, 18]) {
      outlined(brush, '#A9805C', plank, 0, 16, 40)
      box(brush, '#C99A5B', plank + 1, 1, 3, 38)
      box(brush, '#7E5A40', plank + 12, 1, 1, 38)
      for (const nail of [4, 34])
        box(brush, '#6A4A36', plank + 7, nail, 2, 2)
    }
    shade(brush, 0, 40, 36, 2, 0.3)
  })
}

/** The quiet end, about a yard wide. */
function farBank(brush: Brush) {
  longGrass(brush, LEFT, 326, 88, 74)
  longGrass(brush, 552, 326, END - 552, 74)
  softEdge(brush, 'longGrass', 'right', -9, 326, 74)
  softEdge(brush, 'longGrass', 'left', 553, 326, 74)
  flowers(brush, 110, 326, 420, 26)
  put(brush, paintHedge(29 * 16 + 2), 80, 376)
  for (const [x, y, leaves] of [[-80, 330, 'green'], [-30, 344, 'lime'], [20, 334, 'green'], [560, 336, 'green'], [604, 348, 'lime'], [660, 332, 'green'], [698, 350, 'green']] as const)
    tree(brush, x, y, leaves)
  put(brush, paintBush('yellow'), 62, 356)
  put(brush, paintBush('pink'), 544, 354)
  grass(brush, LEFT, 392, WIDE, BOTTOM - 392)
  for (const [x, wide] of [[LEFT, 88], [552, END - 552]] as const)
    softEdge(brush, 'longGrass', 'below', x, 392, wide)
  flowers(brush, LEFT, 392, WIDE, BOTTOM - 392)
}
