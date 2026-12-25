import type { Brush } from '../paint'
import { bank, patch, softEdge } from '../kit/edges'
import { flatStones, gravel, hillTurf, soil } from '../kit/ground'
import { flowers, paintBush, paintPine, paintRock, paintTree } from '../kit/nature'
import { steps } from '../kit/roads'
import { box, outlined, picture, shade } from '../paint'
import { BANKS, browAt, DOME, HILL_PICTURE, LIP, PINES, SKYLINE, TREES, wanderAt } from './layout'
import { paintSky } from './sky'
import { valley } from './valley'

/** The hill itself: turf, the path up it, and everything on it that never moves. */

export function paintHill() {
  return picture(HILL_PICTURE.width, HILL_PICTURE.height, (brush) => {
    brush.translate(-HILL_PICTURE.x, -HILL_PICTURE.y)
    turf(brush)
    valley(brush)
    path(brush)
    rows(brush)
    scenery(brush)
  })
}

const { x: LEFT, width: WIDE } = HILL_PICTURE

function turf(brush: Brush) {
  hillTurf(brush, LEFT, 80, WIDE, LIP - 80)
  brush.drawImage(paintSky('day'), LEFT, HILL_PICTURE.y)
  // The sky is laid over the top of this, down to the same line.
  for (let x = LEFT; x < LEFT + WIDE; x += 2) {
    const top = browAt(x)
    box(brush, '#A5DE8C', x, top, 2, 2)
    box(brush, '#5FA952', x, top + 3 + (x % 8 === 0 ? 1 : 0), 2, 1)
  }
  for (const [x, y, wide, tall] of [[300, 116, 130, 50], [40, 240, 90, 60], [330, 246, 90, 54], [330, 350, 90, 40], [40, 160, 80, 40]] as const)
    patch(brush, 'longGrass', x, y, wide, tall)
  for (const [x, y, wide, tall] of [[290, 170, 140, 36], [180, 262, 120, 44], [200, 340, 60, 40], [36, 246, 90, 20], [330, 370, 90, 24], [-110, 150, 110, 230], [450, 150, 110, 230]] as const)
    flowers(brush, x, y, wide, tall)
}

/** Each stretch of the path, in tiles: along from the works, up, back, and up again to the door. */
const STRETCHES = [
  [4, 22, 2, 9],
  [4, 22, 15, 2],
  [17, 16, 2, 8],
  [9, 16, 10, 2],
  [9, 11, 2, 7],
  [9, 11, 6, 2],
  [13, 9, 2, 4],
] as const

function path(brush: Brush) {
  for (const [x, y, wide, tall] of STRETCHES)
    gravel(brush, x * 16, y * 16, wide * 16, tall * 16)
  for (const [x, y, wide, tall] of STRETCHES)
    flatStones(brush, x * 16 + 2, y * 16 + 1, wide * 16 - 4, tall * 16 - 2)
  edges(brush)
  for (const { y, steps: at } of BANKS) {
    for (let x = LEFT; x < LEFT + WIDE; x += 8)
      bank(brush, x, y + wanderAt(x, at), 8, 24)
    steps(brush, at, y - 4, 32, 32, 'stone')
  }
  // Where people wait for Ida to come to the door. They have not, for some time.
  patch(brush, 'gravel', DOME.middle - 38, DOME.feet - 4, 76, 24)
  flatStones(brush, DOME.middle - 16, DOME.feet, 32, 12)
}

/** The turf creeps over the path from both sides, except where two stretches meet. */
function edges(brush: Brush) {
  for (const [x, y, long] of [[4, 22, 13], [11, 16, 8], [9, 11, 4]] as const)
    softEdge(brush, 'hillTurf', 'below', x * 16, y * 16, long * 16)
  for (const [x, y, long] of [[6, 24, 13], [11, 18, 6], [9, 18, 2], [11, 13, 4]] as const)
    softEdge(brush, 'hillTurf', 'above', x * 16, y * 16, long * 16)
  for (const [x, y, long] of [[4, 22, 9], [17, 18, 1], [9, 11, 2], [9, 15, 3], [13, 9, 2]] as const)
    softEdge(brush, 'hillTurf', 'right', x * 16, y * 16, long * 16)
  for (const [x, y, long] of [[6, 24, 7], [19, 16, 3], [19, 21, 3], [11, 15, 1], [15, 9, 4]] as const)
    softEdge(brush, 'hillTurf', 'left', x * 16, y * 16, long * 16)
}

/** Earth for the leeks. They are sprites, so you can walk behind them. */
function rows(brush: Brush) {
  shade(brush, 46, 159, 86, 3)
  outlined(brush, '#A2784A', 44, 126, 88, 35)
  box(brush, '#C99A5B', 45, 127, 86, 1)
  soil(brush, 46, 128, 84, 30)
}

function scenery(brush: Brush) {
  const put = (canvas: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(canvas, x, feet - canvas.height)
  // On the banks, and outside the map where nobody goes.
  for (const [x, feet, kind] of [[40, 232, 'flat'], [214, 236, 'small'], [392, 230, 'big'], [96, 330, 'small'], [360, 332, 'flat'], [-60, 236, 'big'], [500, 330, 'big'], [-96, 300, 'flat']] as const)
    put(paintRock(kind), x, feet)
  for (const [x, feet, flowersOn] of [[8, 212, 'none'], [420, 212, 'yellow'], [6, 308, 'yellow'], [424, 308, 'none'], [310, 232, 'white']] as const)
    put(paintBush(flowersOn), x, feet)
  for (const [x, feet, leaves] of [[-118, 210, 'blue'], [-70, 196, 'green'], [-36, 214, 'blue'], [450, 204, 'blue'], [490, 214, 'green'], [532, 200, 'blue'], [-104, 380, 'green'], [-52, 368, 'blue'], [-14, 392, 'blue'], [452, 386, 'green'], [496, 372, 'blue'], [540, 392, 'blue']] as const)
    put(paintPine(leaves), x, feet)
}

/** What stands on the top of the hill with only sky behind it, for a sprite to lay over the sky. */
export function paintSkyline() {
  return picture(HILL_PICTURE.width, SKYLINE.tall, (brush) => {
    brush.translate(-HILL_PICTURE.x, -HILL_PICTURE.y)
    for (const { x, feet, leaves } of PINES)
      brush.drawImage(paintPine(leaves), x, feet - 56)
    for (const x of [TREES.left, TREES.right])
      brush.drawImage(paintTree('green'), x, TREES.feet - 46)
  })
}
