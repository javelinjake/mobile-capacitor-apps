import type { Brush } from '../../paint'
import { softEdge } from '../../kit/edges'
import { fence } from '../../kit/fences'
import { flatStones, grass, hillTurf, lanePath, longGrass, planks } from '../../kit/ground'
import { flowers, paintBush, paintHedge, paintPine, paintReeds, paintRock, tree } from '../../kit/nature'
import { railway } from '../../kit/roads'
import { sprinkle } from '../../kit/shapes'
import { snowAlong } from '../../kit/snow'
import { box, outlined, picture, PLUM, scatter, shade } from '../../paint'
import { ferryHouse, mill } from './buildings'
import { FRONTS, PATH, PLATFORM, POND_PICTURE, STAGES } from './layout'
import { banksAt, pondEdge } from './pond'
import { willow } from './willow'

/** Nether Creak, both halves of it: everything that never moves. The water is a sprite, and so is all that ought to go round. */

const { left: BEFORE, top: ABOVE, width: WIDE, height: TALL } = POND_PICTURE
const LEFT = -BEFORE
const TOP = -ABOVE
const END = WIDE - BEFORE
const BOTTOM = TALL - ABOVE

export function paintPondside() {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(BEFORE, ABOVE)
    grass(brush, LEFT, TOP, WIDE, TALL)
    behind(brush)
    ferrySide(brush)
    millSide(brush)
    longWayRound(brush)
    pondEdge(brush)
    farShore(brush)
    halt(brush)
    ferryHouse(brush)
    mill(brush)
    greens(brush)
    stages(brush)
    bridge(brush)
    nearest(brush)
  })
}

const put = (brush: Brush, sprite: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(sprite, x, feet - sprite.height)

/** Fields going up to a wood, with the stream coming down through the middle of them. */
function behind(brush: Brush) {
  hillTurf(brush, LEFT, TOP, WIDE, 116)
  softEdge(brush, 'hillTurf', 'below', LEFT, TOP + 116, WIDE)
  for (const [x, y, leaves] of [[-90, -140, 'green'], [-46, -146, 'lime'], [6, -138, 'green'], [60, -146, 'green'], [118, -140, 'lime'], [186, -146, 'green'], [236, -138, 'green'], [392, -142, 'lime'], [446, -138, 'green'], [668, -146, 'green'], [716, -136, 'lime']] as const)
    tree(brush, x, y, leaves)
  put(brush, paintPine(), 160, -78)
  put(brush, paintPine('green'), 420, -70)
  put(brush, paintPine(), 700, -40)
  fence(brush, 'rails', LEFT, -46, 330)
  fence(brush, 'rails', 402, -46, 90)
  // Where the pond gets it from: a small stream, in no hurry either.
  for (let y = -110; y < 56; y++) {
    const middle = 332 + Math.round(Math.sin(y / 21) * 14)
    const half = 6 + Math.round((y + 110) / 24)
    box(brush, '#A08A5E', middle - half - 2, y, half * 2 + 4, 1)
    box(brush, '#3E8C8E', middle - half, y, half * 2, 1)
    if (y % 5 === 0)
      box(brush, '#55A5A2', middle - half + 2 + Math.floor(scatter(y, 1, 481) * half), y, 6, 1)
  }
  flowers(brush, 40, -30, 200, 60)
  flowers(brush, 380, -30, 110, 60)
}

/** Reeds and willows along the top of the pond, where nobody can get to. */
function farShore(brush: Brush) {
  for (const [x, feet] of [[236, 74], [250, 66], [268, 58], [284, 54], [392, 56], [410, 62], [426, 70]] as const)
    put(brush, paintReeds(x % 2), x, feet)
  willow(brush, 232, 48)
  willow(brush, 402, 40)
  put(brush, paintRock('small'), 300, 58)
  put(brush, paintRock('small'), 366, 56)
}

/** Trodden earth, from the platform to the water. */
function ferrySide(brush: Brush) {
  lanePath(brush, 0, FRONTS, 228, 112)
  softEdge(brush, 'grass', 'right', 0, FRONTS, 112)
  softEdge(brush, 'grass', 'above', 0, 208, 228)
  // One worn line, from the ferry house to where Osk stands.
  sprinkle(168, 104, 34, 90, { every: 5, chance: 0.5, salt: 483 }, (x, y) => box(brush, '#E8C78A', x, y, 3, 1))
  trodden(brush, 176, 206, 118)
}

/** The yard of the mill: flat stones, with flour in the cracks. */
function millSide(brush: Brush) {
  flatStones(brush, 448, FRONTS, 216, 112)
  softEdge(brush, 'grass', 'left', 664, FRONTS, 112)
  softEdge(brush, 'grass', 'above', 448, 208, 216)
  sprinkle(540, 100, 60, 34, { every: 6, chance: 0.6, salt: 485 }, (x, y) => box(brush, 'rgba(255, 253, 244, 0.75)', x, y, 2 + x % 3, 1))
  trodden(brush, 540, 206, 118)
}

/** A path worn down through the grass, from a bank to the long way round. */
function trodden(brush: Brush, x: number, y: number, long: number) {
  for (let down = 0; down < long; down++) {
    const middle = x + Math.round(Math.sin(down / 17) * 9)
    for (let across = -9; across <= 9; across++) {
      const far = Math.abs(across) / 9
      if (scatter(middle + across, y + down, 487) > far * far * 1.2)
        box(brush, scatter(across, down, 489) > 0.8 ? 'rgba(241, 204, 153, 0.75)' : 'rgba(232, 199, 138, 0.6)', middle + across, y + down, 1, 1)
    }
  }
}

function longWayRound(brush: Brush) {
  const { top, bottom } = PATH
  lanePath(brush, LEFT, top, WIDE, bottom - top)
  softEdge(brush, 'grass', 'below', LEFT, top, WIDE)
  softEdge(brush, 'grass', 'above', LEFT, bottom, WIDE)
}

/** The end of the branch line, and the boards you get off on to. */
function halt(brush: Brush) {
  const { left, right, top, bottom } = PLATFORM
  railway(brush, LEFT, top - 27, right - LEFT - 16)
  outlined(brush, '#7A4A33', right - 20, top - 34, 6, 26)
  outlined(brush, '#B23F3A', right - 26, top - 32, 16, 7)
  for (const stripe of [right - 23, right - 16])
    box(brush, '#FFF3DC', stripe, top - 31, 3, 5)
  planks(brush, left, top, right - left, bottom - top)
  box(brush, '#FFF3DC', left, top, right - left, 3)
  box(brush, 'rgba(32, 18, 58, 0.3)', left, bottom, right - left, 3)
  box(brush, PLUM, left, bottom - 1, right - left, 1)
  snowAlong(brush, left, top + 1, right - left, 3)
}

/** The grass on both sides, and what grows on it. */
function greens(brush: Brush) {
  flowers(brush, 20, 216, 150, 90)
  flowers(brush, 480, 216, 60, 90)
  flowers(brush, 566, 276, 90, 38)
  put(brush, paintBush('yellow'), -40, 178)
  put(brush, paintBush('white'), -56, 236)
  put(brush, paintBush('pink'), 672, 184)
  put(brush, paintBush('blue'), 684, 248)
  put(brush, paintReeds(0), 212, 262)
  put(brush, paintReeds(1), 232, 296)
  put(brush, paintReeds(1), 414, 296)
  put(brush, paintReeds(0), 444, 254)
  willow(brush, -84, 262)
  willow(brush, 712, 276)
}

/** Planks on legs, out over the water, with a post at each corner for tying a ferry to. */
function stages(brush: Brush) {
  const { top, bottom, home, mill: far } = STAGES
  for (const { left, right } of [home, far]) {
    shade(brush, left, bottom, right - left, 5, 0.34)
    outlined(brush, '#7E5A40', left, top, right - left, bottom - top + 3)
    planks(brush, left + 1, top + 1, right - left - 2, bottom - top - 2)
    box(brush, '#6A4A36', left + 1, bottom - 1, right - left - 2, 3)
    snowAlong(brush, left + 1, top + 1, right - left - 2, 3)
  }
}

/** A plain one, with a rail. It has never once let anybody down, and has never been thanked. */
function bridge(brush: Brush) {
  const { top, bottom, bridge: { left, right } } = PATH
  const { left: from, right: to } = banksAt(330)
  shade(brush, from - 4, bottom, to - from + 8, 5, 0.34)
  outlined(brush, '#7E5A40', left, top + 1, right - left, bottom - top - 1)
  for (let x = left + 1; x < right - 1; x += 7) {
    box(brush, x % 2 === 0 ? '#B08864' : '#A9805C', x, top + 2, 6, bottom - top - 3)
    box(brush, '#C99A5B', x, top + 2, 1, bottom - top - 3)
  }
  for (const y of [top - 8, bottom - 9]) {
    for (const x of [left, left + 32, right - 4]) {
      outlined(brush, '#8A5A3C', x, y, 4, 12)
      snowAlong(brush, x, y + 1, 4, 1)
    }
    outlined(brush, '#A2683A', left - 1, y + 2, right - left + 2, 3)
    snowAlong(brush, left, y + 2, right - left, 2)
  }
}

/** The far side of the path: long grass, a hedge, and trees whose tops you see over. */
function nearest(brush: Brush) {
  for (const [from, to] of [[LEFT, 300], [372, END]] as const) {
    longGrass(brush, from, 392, to - from, BOTTOM - 392)
    softEdge(brush, 'longGrass', 'above', from, 392, to - from)
  }
  put(brush, paintHedge(18 * 16), 6, 410)
  put(brush, paintHedge(18 * 16), 380, 410)
  for (const [x, y, leaves] of [[-88, 372, 'green'], [-40, 380, 'lime'], [96, 384, 'green'], [214, 388, 'lime'], [420, 386, 'green'], [560, 384, 'lime'], [664, 374, 'green'], [710, 384, 'green']] as const)
    tree(brush, x, y, leaves)
  put(brush, paintBush('white'), 288, 402)
  put(brush, paintBush('yellow'), 366, 404)
}
