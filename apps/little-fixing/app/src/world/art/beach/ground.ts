import type { Brush } from '../paint'
import { grass, sand } from '../kit/ground'
import { asEvergreen, SNOW, snowNow } from '../kit/months'
import { paintRock } from '../kit/nature'
import { quayEdge } from '../kit/quay'
import { pavement, steps } from '../kit/roads'
import { line, oval, sprinkle, within } from '../kit/shapes'
import { settled } from '../kit/snow'
import { water } from '../kit/water'
import { box, picture, PLUM, scatter, shade } from '../paint'
import { PATH_UP, ROCKS_FROM, shoreAt, TIDELINE_PICTURE, WALL, WALL_ENDS, wetAt } from './layout'

/** The beach, all but what moves: the promenade over the sea wall, the grass at the harbour end, the sand, and the wet sand. */

const { left: LEFT, top: TOP, width: WIDTH, height: HEIGHT } = TIDELINE_PICTURE
const RIGHT = WIDTH - LEFT
const BOTTOM = HEIGHT - TOP

export function paintTideline() {
  return picture(WIDTH, HEIGHT, (brush) => {
    brush.translate(LEFT, TOP)
    water(brush, -LEFT, 176, WIDTH, BOTTOM - 176)
    sand(brush, -LEFT, 36, WIDTH, 136)
    for (let x = -LEFT; x < RIGHT; x += 4)
      wetSand(brush, x)
    leftByTheTide(brush)
    if (snowNow() > 0)
      snowOnTheSand(brush)
    seaWall(brush)
    bankOfGrass(brush)
    rocks(brush)
  })
}

/** Four pixels across, from where it was last wet down to the sea. It shines a bit near the bottom. */
function wetSand(brush: Brush, x: number) {
  const [from, to] = [wetAt(x), shoreAt(x) + 6]
  box(brush, '#E6CC8C', x, from, 4, 5)
  box(brush, '#E2C684', x, from + 4, 4, to - from - 4)
  if (scatter(x / 4, 1, 173) < 0.3)
    box(brush, '#E2C684', x, from + 1, 3, 1)
  for (let y = from + 12; y < to; y += 6) {
    if (scatter(x / 4, y, 174) < 0.16)
      box(brush, '#EBDDAF', x, y, 4, 1)
  }
}

/** The line it gets its name from: bits of weed, small shells and small stones, where the last tide stopped. Too small to be worth picking up. */
function leftByTheTide(brush: Brush) {
  for (let x = -LEFT; x < RIGHT; x += 3) {
    const roll = scatter(x, 2, 175)
    const y = wetAt(x) + Math.round(3 * Math.sin(x / 9)) - 1
    if (roll < 0.42) {
      box(brush, roll < 0.2 ? '#4A6E62' : '#5E8A72', x, y, 3, 1)
      if (roll < 0.14)
        box(brush, '#4A6E62', x + 1, y - 1, 1, 3)
    }
    else if (roll > 0.94) {
      box(brush, '#B4B0C4', x, y - 1, 2, 2)
      box(brush, '#8E8AA0', x, y + 1, 2, 1)
    }
    else if (roll > 0.89) {
      box(brush, '#FFFFFF', x, y - 1, 2, 1)
      box(brush, '#F0A98E', x, y, 2, 1)
    }
  }
}

/** Down as far as the last tide came, and no further. Salt sees to that. */
function snowOnTheSand(brush: Brush) {
  const isThick = snowNow() === 2
  const endsAt = (x: number) => wetAt(x) - 7 - Math.round(3 * Math.sin(x / 13))
  if (isThick) {
    for (let x = -LEFT; x < RIGHT; x += 2) {
      box(brush, SNOW.face, x, 40, 2, endsAt(x) - 40)
      box(brush, SNOW.shade, x, endsAt(x), 2, 1)
    }
    sprinkle(-LEFT, WALL.foot, WIDTH, 80, { every: 12, chance: 0.7, salt: 176 }, (x, y) => box(brush, SNOW.shade, x, y, 3, 1))
  }
  // A few bare places when there is a lot of it, and when there is only a bit left, a few drifts.
  sprinkle(-LEFT, WALL.foot + 6, WIDTH, 78, { every: 34, chance: isThick ? 0.4 : 0.75, salt: 178 }, (x, y, roll) => driftOrBare(brush, x, y, roll, (at, foot) => foot <= endsAt(at)))
}

/** A drift, or a bare place when there is snow all round it, as long as both ends of it are far enough up the sand. */
export function driftOrBare(brush: Brush, x: number, y: number, roll: number, isDry: (x: number, foot: number) => boolean) {
  const isThick = snowNow() === 2
  const [wide, tall] = [18 + Math.floor(roll * 26), 5 + Math.floor(roll * 10 % 1 * 5)]
  if (!isDry(x, y + tall) || !isDry(x + wide, y + tall))
    return
  oval(brush, isThick ? SNOW.shade : SNOW.top, x, y, wide, tall)
  oval(brush, isThick ? '#EBDDAF' : SNOW.face, x + 1, y + 1, wide - 2, tall - (isThick ? 1 : 2))
  if (!isThick)
    box(brush, SNOW.shade, x + 4, y + tall - 1, wide - 8, 1)
}

function seaWall(brush: Brush) {
  const from = -LEFT
  const wide = WALL_ENDS - from
  pavement(brush, from, -TOP, wide, TOP + WALL.top)
  quayEdge(brush, from, WALL.top, wide, 'below', WALL.foot - WALL.top - 6)
  shade(brush, from, WALL.foot, wide, 4, 0.2)
  shade(brush, from, WALL.foot + 4, wide, 3, 0.1)
  // Rusty rings, for boats that used to come up this far, and a pipe that hardly drips.
  for (const x of [58, 216, 374]) {
    box(brush, PLUM, x, 31, 5, 6)
    box(brush, '#B98F5A', x + 1, 32, 3, 1)
    box(brush, '#6B6785', x + 1, 34, 3, 2)
  }
  oval(brush, PLUM, 296, 33, 13, 12)
  oval(brush, '#4A4270', 298, 35, 9, 8)
  box(brush, '#9CCBE2', 301, 43, 2, 14)
  oval(brush, '#E2C684', 292, 57, 21, 8)
  oval(brush, '#9CCBE2', 296, 59, 13, 4)
  // Sand blown up against the foot of it.
  for (const [x, long] of [[-40, 60], [120, 74], [250, 34], [330, 90]] as const) {
    oval(brush, '#E6CC8C', x, 55, long, 9)
    oval(brush, '#F3DDA6', x + 2, 57, long - 4, 9)
  }
}

/** The end of the wall, and the long grass that holds the sand up from there to the harbour. */
function bankOfGrass(brush: Brush) {
  const wide = RIGHT - WALL_ENDS
  within(brush, WALL_ENDS, -TOP, wide, TOP + 90, () => {
    grass(brush, WALL_ENDS, -TOP, wide, TOP + 34)
    for (let x = WALL_ENDS; x < RIGHT; x += 4) {
      const foot = 44 + Math.round(7 * Math.sin(x / 26) + 5 * Math.sin(x / 11))
      box(brush, '#79C267', x, 30, 4, foot - 30)
      box(brush, '#5FA952', x, foot - 4, 4, 3)
      box(brush, '#E2C684', x, foot, 4, 4)
      box(brush, '#E6CC8C', x, foot + 4, 4, 3)
    }
  })
  steps(brush, PATH_UP.x, -TOP, PATH_UP.width, TOP + WALL.foot, 'timber')
  sprinkle(WALL_ENDS + 4, -TOP, wide, TOP + 30, { every: 15, chance: 0.85, salt: 181 }, (x, y, roll) => {
    const isOnThePath = x + 12 > PATH_UP.x && x < PATH_UP.x + PATH_UP.width
    if (x > WALL_ENDS && y < 30 && !isOnThePath)
      marram(brush, x, y, roll)
  })
  // A broken end, with the stones it has dropped.
  for (let row = 0; row < 7; row++)
    box(brush, row % 2 === 0 ? '#7E768C' : '#867E94', WALL_ENDS, 18 + row * 6, 5 + Math.floor(scatter(row, 1, 182) * 9), 5)
  for (const [x, y] of [[456, 58], [470, 62], [462, 66]] as const) {
    oval(brush, PLUM, x, y, 11, 8)
    oval(brush, '#867E94', x + 1, y + 1, 9, 6)
    box(brush, '#B7ADBC', x + 3, y + 1, 4, 1)
  }
}

/** The grass by the sea: long and thin, and green all winter, more or less. 12 by 11. */
function marram(brush: Brush, x: number, y: number, roll: number) {
  asEvergreen(() => {
    for (const [from, to, tall] of [[2, 0, 7], [4, 3, 10], [6, 8, 9], [8, 11, 6]] as const)
      line(brush, roll < 0.4 ? '#2F8A57' : '#5B9A3F', x + from, y + 10, x + to, y + 10 - tall)
    line(brush, '#B4E07F', x + 5, y + 9, x + 5, y + 2)
  })
}

/** The harbour end, where it all goes to rock, with a pool in the middle that the sea has forgotten. */
function rocks(brush: Brush) {
  // One dark mass with a ragged edge, and then the ones you can tell apart.
  for (let y = 34; y < 236; y += 4) {
    const from = ROCKS_FROM + 22 + Math.round(5 * Math.sin(y / 17) + 3 * Math.sin(y / 7))
    box(brush, PLUM, from - 1, y, RIGHT - from, 4)
    box(brush, scatter(y, 1, 183) < 0.5 ? '#6B6785' : '#5F5870', from, y, RIGHT - from, 4)
  }
  const put = (size: 'small' | 'big' | 'flat', x: number, y: number) => brush.drawImage(settled(paintRock(size, y > 176)), x, y)
  for (const [x, y] of [[664, 40], [690, 46], [652, 62], [676, 66], [700, 72], [662, 84], [688, 92], [656, 104], [680, 112], [704, 108]] as const)
    put('big', x, y)
  pool(brush, 612, 144)
  for (const [x, y] of [[662, 128], [688, 134], [670, 152], [692, 158], [662, 172], [686, 180], [664, 196], [690, 202], [672, 214]] as const)
    put('big', x, y)
  for (const [x, y] of [[606, 178], [630, 184], [612, 194], [640, 198]] as const)
    put('big', x, y)
  for (const [x, y] of [[636, 210], [656, 222], [618, 208]] as const)
    put('small', x, y)
}

/** 56 by 34: a dark rim, and the sky lying in it. */
function pool(brush: Brush, x: number, y: number) {
  oval(brush, PLUM, x - 4, y, 58, 34)
  oval(brush, '#6B6785', x - 3, y + 1, 56, 32)
  oval(brush, '#8E8AA0', x - 2, y + 1, 54, 28)
  oval(brush, PLUM, x + 6, y + 6, 36, 20)
  oval(brush, '#2F749C', x + 7, y + 7, 34, 18)
  oval(brush, '#5FBBD6', x + 9, y + 8, 28, 9)
  box(brush, '#D8F3F8', x + 14, y + 10, 9, 1)
  for (const [across, down] of [[10, 20], [14, 22], [33, 20], [36, 16]] as const)
    box(brush, '#5E8A72', x + across, y + down, 3, 2)
  box(brush, '#E8604E', x + 27, y + 21, 3, 2)
}
