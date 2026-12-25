import type { Brush } from '../paint'
import { building, buildingLit } from '../kit/buildings'
import { softEdge } from '../kit/edges'
import { fence, fenceDown } from '../kit/fences'
import { chandlery } from '../kit/fronts'
import { grass, hillTurf, planks } from '../kit/ground'
import { write } from '../kit/letters'
import { flowers, hedge, paintBush, paintPine, paintTree } from '../kit/nature'
import { pile, quayEdge, quayStone } from '../kit/quay'
import { cobbles, kerb, pavement, roadEdges, steps, tramAlong } from '../kit/roads'
import { within } from '../kit/shapes'
import { streetLampLit } from '../kit/street-things'
import { lapping, ripples, water } from '../kit/water'
import { box, picture, PLUM, shade } from '../paint'
import { lookoutLit, office, OFFICE_X, paintLookout } from './office'

/** The harbour: 48 by 30 tiles, 64 pixels more at each side and above, and some of the green below the road. */
export const HARBOUR_PICTURE = { left: 64, top: 64, width: 896, height: 592 }

const { left: LEFT, top: TOP, width: WIDE, height: TALL } = HARBOUR_PICTURE
/** Where the picture ends, counted from the first tile. */
const RIGHT = WIDE - LEFT
const BOTTOM = TALL - TOP

/** The two buildings on the old quay: the left of each wall, and where they meet the ground. */
export const BUILT = { dov: { x: 16, feet: 128 }, noor: { x: OFFICE_X, feet: 128 } }
/** Where each street lamp stands: its left edge, and its feet. */
export const LAMPS = [[129, 142], [225, 366], [609, 366], [625, 222]] as const

/** Everything that is not water. The sea is laid over the ground with these cut out of it. */
const LAND: readonly (readonly [number, number, number, number])[] = [
  // The hill and the old quay, down to the weed on its wall.
  [-LEFT, -TOP, LEFT + 262, 192],
  [-LEFT, 112, LEFT + 288, 98],
  // The bank the steps go up, then the long quay and all that is below it.
  [-LEFT, 208, LEFT + 64, 70],
  [-LEFT, 272, WIDE, TALL],
  // The jetty, and the end of it.
  [368, 160, 32, 112],
  [352, 128, 64, 41],
  // The sea wall, and the lighthouse's own bit of it.
  [512, 30, 48, 246],
  [558, 188, 82, 54],
  // The pier, where it leaves the shore.
  [640, 250, RIGHT - 640, 60],
]

/** Painted from the first tile, so x and y are the same numbers here as in the map. */
function fromFirstTile(paint: (brush: Brush) => void, tall = TALL) {
  return picture(WIDE, tall, (brush) => {
    brush.translate(LEFT, TOP)
    paint(brush)
  })
}

export function paintHarbour() {
  return fromFirstTile((brush) => {
    hill(brush)
    oldQuay(brush)
    longQuay(brush)
    noorsPaint(brush)
    road(brush)
    green(brush)
    seaWall(brush)
    jetty(brush)
    pier(brush)
  })
}

const stand = (brush: Brush, what: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(what, x, feet - what.height)

/** Green, behind the roofs, so the stone has something to be next to. */
function hill(brush: Brush) {
  hillTurf(brush, -LEFT, -TOP, LEFT + 256, 192)
  flowers(brush, -50, -40, 90, 60)
  for (const [x, feet, leaves] of [[-58, 4, 'blue'], [14, -8, 'green'], [66, 8, 'blue'], [118, -4, 'blue'], [212, 14, 'green'], [-30, 40, 'blue']] as const) {
    shade(brush, x + 2, feet - 3, 30, 5, 0.2)
    stand(brush, paintPine(leaves), x, feet)
  }
  stand(brush, paintTree('lime'), 156, 26)
  stand(brush, paintBush('yellow'), 184, 34)
  stand(brush, paintBush('pink'), -20, 76)
  // It stops at a line of old stone, with the turf coming over the top.
  quayStone(brush, 250, -TOP, 12, 192)
  quayEdge(brush, 256, -TOP, 192, 'right')
  softEdge(brush, 'hillTurf', 'right', 250, -TOP, 186)
}

/** Up the steps: Dov's, Noor's, and the crane at the far end. */
function oldQuay(brush: Brush) {
  quayStone(brush, 0, 112, 288, 80)
  hillTurf(brush, -LEFT, 108, LEFT + 6, 170)
  softEdge(brush, 'hillTurf', 'right', 6, 120, 158)
  quayEdge(brush, 282, 112, 76, 'right')
  quayEdge(brush, 64, 186, 224, 'below', 18)
  building(brush, BUILT.dov.x, BUILT.dov.feet, chandlery())
  building(brush, BUILT.noor.x, BUILT.noor.feet, office)
  paintLookout(brush, BUILT.noor.x + 34, 45)
  hedge(brush, -3, 122, false)
  hedge(brush, -3, 138, false)
  hedge(brush, -3, 154, false)
  hedge(brush, -3, 170, true)
}

const CHALK = 'rgba(255, 248, 234, 0.85)'

/** What Noor has painted on the stone. The standing area is for standing in. Nobody ever is. */
function noorsPaint(brush: Brush) {
  for (const [x, y, width, height] of [[185, 154, 30, 2], [185, 176, 30, 2], [185, 154, 2, 24], [213, 154, 2, 24]] as const)
    box(brush, '#E8C25A', x, y, width, height)
  for (const x of [194, 202]) {
    box(brush, '#E8C25A', x, 161, 4, 7)
    box(brush, '#E8C25A', x, 170, 4, 3)
  }
  write(brush, 'mind the edge', 86, 293, CHALK)
  write(brush, 'this edge is fine', 640, 355, CHALK)
}

/** The quay everybody walks on, and the way up from it. */
function longQuay(brush: Brush) {
  quayStone(brush, 0, 272, RIGHT, 92)
  // The steps, with grass at one side and the drop at the other.
  quayStone(brush, 12, 192, 52, 80)
  steps(brush, 16, 192, 42, 80, 'stone')
  quayEdge(brush, 58, 192, 80, 'right')
  hillTurf(brush, -LEFT, 192, LEFT + 10, 172)
  softEdge(brush, 'hillTurf', 'right', 10, 192, 172)
  fenceDown(brush, 'stone wall', 2, 266, 98)
  fenceDown(brush, 'stone wall', 756, 300, 64)
  for (const [from, to] of [[64, 512], [560, 640]] as const)
    quayEdge(brush, from, 272, to - from, 'above')
  // Where the sea wall and the old quay throw their shade on the stone below.
  shade(brush, 64, 278, 10, 2, 0.12)
}

function road(brush: Brush) {
  kerb(brush, -LEFT, 364, WIDE)
  cobbles(brush, -LEFT, 368, WIDE, 48)
  roadEdges(brush, -LEFT, 368, WIDE, 48)
  tramAlong(brush, -LEFT, 384, WIDE)
  pavement(brush, -LEFT, 416, WIDE, 18)
}

/** Below the road: a low wall, and somebody's grass. */
function green(brush: Brush) {
  grass(brush, -LEFT, 430, WIDE, BOTTOM - 430)
  flowers(brush, -LEFT, 456, WIDE, 60)
  fence(brush, 'stone wall', -LEFT, 447, WIDE)
  shade(brush, -LEFT, 447, WIDE, 3, 0.18)
  for (const [x, feet, leaves] of [[-40, 520, 'green'], [62, 506, 'green'], [148, 526, 'lime'], [262, 512, 'green'], [352, 528, 'green'], [452, 508, 'lime'], [560, 524, 'green'], [668, 508, 'green'], [764, 526, 'green']] as const) {
    shade(brush, x + 1, feet - 4, 34, 6, 0.2)
    stand(brush, paintTree(leaves), x, feet)
  }
  for (const [x, feet, blossom] of [[24, 474, 'pink'], [206, 470, 'white'], [410, 476, 'yellow'], [516, 470, 'pink'], [716, 474, 'blue']] as const)
    stand(brush, paintBush(blossom), x, feet)
}

/** Three tiles wide and fifteen long, with a kerb on the side the weather comes from. */
function seaWall(brush: Brush) {
  quayStone(brush, 512, 30, 48, 246)
  quayEdge(brush, 512, 30, 242, 'left')
  quayEdge(brush, 512, 30, 48, 'above')
  // The parapet, for leaning on. It stops where the lighthouse starts, and goes on after it.
  for (const [from, long] of [[34, 150], [226, 46]] as const) {
    box(brush, PLUM, 553, from - 1, 9, long + 2)
    box(brush, '#C6BCCB', 554, from, 6, long)
    box(brush, '#DDD5DD', 554, from, 2, long)
    box(brush, '#8F8799', 560, from, 1, long)
    for (let joint = from + 18; joint < from + long; joint += 20)
      box(brush, '#A299A8', 554, joint, 6, 1)
  }
  // The lighthouse's own ground.
  quayStone(brush, 556, 188, 84, 34)
  quayEdge(brush, 560, 218, 80, 'below', 18)
  quayEdge(brush, 634, 188, 30, 'right')
}

function jetty(brush: Brush) {
  planks(brush, 368, 160, 32, 114)
  planks(brush, 352, 128, 64, 32)
  for (const x of [368, 398]) {
    box(brush, '#8D5D39', x, 160, 2, 113)
    box(brush, PLUM, x === 368 ? 367 : 400, 160, 1, 112)
  }
  box(brush, '#D9A877', 352, 128, 64, 1)
  box(brush, PLUM, 352, 127, 64, 1)
  box(brush, PLUM, 351, 128, 1, 32)
  box(brush, PLUM, 416, 128, 1, 32)
  // The end of it is wider than the rest, so you can see its legs.
  for (const x of [352, 400]) {
    within(brush, x, 160, 16, 9, () => {
      water(brush, x, 160, 16, 9, 0, 'harbour')
      box(brush, 'rgba(32, 18, 58, 0.4)', x, 160, 16, 9)
      pile(brush, x + (x === 352 ? 1 : 9), 160, 9)
    })
    box(brush, '#A8764A', x, 158, 16, 2)
    box(brush, PLUM, x, 160, 16, 1)
  }
}

/** The pier goes off to the right behind its gates. */
function pier(brush: Brush) {
  water(brush, 640, 250, RIGHT - 640, 10, 0, 'harbour')
  planks(brush, 640, 252, RIGHT - 640, 52)
  box(brush, PLUM, 640, 251, RIGHT - 640, 1)
  box(brush, '#D9A877', 640, 252, RIGHT - 640, 1)
  fenceDown(brush, 'seafront', 640, 250, 54)
}

/** How far down the sea comes, behind the edge of the long quay. */
export const SEA_ENDS = 276

/** The sea, two frames of it, with the land cut out. It goes from the picture's top down to `SEA_ENDS`. */
export function paintHarbourWater(frame: number) {
  return fromFirstTile((brush) => {
    water(brush, -LEFT, -TOP, WIDE, SEA_ENDS + TOP, frame, 'harbour')
    // The shade the old quay and the jetty throw, and the water against every wall.
    box(brush, 'rgba(32, 18, 58, 0.18)', 64, 210, 224, 6)
    lapping(brush, 64, 210, 224, frame)
    lapping(brush, 558, 242, 82, frame)
    box(brush, 'rgba(32, 18, 58, 0.22)', 400, 162, 5, 110)
    for (const x of [355, 412])
      ripples(brush, x, 168, 6, frame)
    for (const [x, y, width, height] of LAND)
      brush.clearRect(x, y, width, height)
  }, SEA_ENDS + TOP)
}

/** What shines after dark whatever is mended: windows and lamps. */
export function paintHarbourLit() {
  return fromFirstTile((brush) => {
    buildingLit(brush, BUILT.dov.x, BUILT.dov.feet, chandlery())
    buildingLit(brush, BUILT.noor.x, BUILT.noor.feet, office)
    lookoutLit(brush, BUILT.noor.x + 34, 45)
    for (const [x, feet] of LAMPS)
      streetLampLit(brush, x, feet)
  })
}
