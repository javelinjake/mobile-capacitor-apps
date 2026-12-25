import type { Brush } from '../../paint'
import { softEdge } from '../../kit/edges'
import { fence } from '../../kit/fences'
import { grass, hillTurf, longGrass, planks } from '../../kit/ground'
import { flowers, paintBush, paintHedge, paintPine, paintReeds, paintRock, tree } from '../../kit/nature'
import { cobbles, pavement, railway, steps } from '../../kit/roads'
import { oval, stones } from '../../kit/shapes'
import { box, outlined, picture, PLUM, shade } from '../../paint'
import { paintSheep } from '../../hill/sheep'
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
    shade(brush, from, bottom, to - from, 5, 0.26)
    softEdge(brush, 'grass', 'above', from + 2, bottom + 1, to - from - 4)
  }
  for (const from of [first, second]) {
    steps(brush, from, top, 32, bottom - top)
    for (const post of [from - 6, from + 32]) {
      outlined(brush, '#CAC1CC', post, top - 6, 7, bottom - top + 6)
      box(brush, '#E2DBE4', post + 1, top - 5, 2, bottom - top + 3)
      outlined(brush, '#E2DBE4', post - 1, top - 9, 9, 6)
    }
  }
}

/** The green, with the flowers that like being shaken. */
function green(brush: Brush) {
  grass(brush, LEFT, WALL.bottom, WIDE, BOTTOM - WALL.bottom)
  flowers(brush, 20, WALL.bottom + 14, 90, 60)
  flowers(brush, 196, 246, 150, 34)
  flowers(brush, 520, WALL.bottom + 16, 110, 60)
  // Trodden, at the bottom of both flights of steps.
  for (const x of WALL.steps)
    oval(brush, 'rgba(232, 211, 166, 0.3)', x + 1, WALL.bottom - 4, 30, 16)
  for (const [x, feet, colour] of [[-28, 236, 'pink'], [-34, 274, 'white'], [632, 240, 'white'], [640, 276, 'blue']] as const)
    put(brush, paintBush(colour), x, feet)
  for (const [x, y, leaves] of [[-74, 196, 'green'], [-88, 246, 'lime'], [662, 190, 'lime'], [690, 236, 'green']] as const)
    tree(brush, x, y, leaves)
  pond(brush)
}

function pond(brush: Brush) {
  const { x, y, width, height } = POND
  oval(brush, '#5FA952', x - 5, y - 4, width + 10, height + 10)
  oval(brush, '#C8B583', x - 2, y - 2, width + 4, height + 4)
  oval(brush, PLUM, x, y, width, height)
  oval(brush, '#3FA3C4', x + 1, y + 1, width - 2, height - 2)
  oval(brush, '#5FBBD6', x + 8, y + 4, width - 34, height - 26)
  for (const [padX, padY] of [[72, 34], [80, 28], [66, 39]] as const) {
    oval(brush, '#2F8A57', x + padX, y + padY, 9, 5)
    box(brush, '#7FD48E', x + padX + 2, y + padY + 1, 3, 1)
  }
  box(brush, '#F093B4', x + 75, y + 33, 3, 2)
  put(brush, paintReeds(0), x + width - 14, y + 26)
  put(brush, paintRock('small'), x - 4, y + height + 2)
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
  flowers(brush, LEFT, 392, WIDE, BOTTOM - 392)
}
