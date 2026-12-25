import type { Brush } from '../paint'
import { softEdge } from '../kit/edges'
import { fence } from '../kit/fences'
import { grass, lanePath, sand } from '../kit/ground'
import { flowerBed, flowers, paintBush, paintHedgeDown, paintSunflower, paintTree } from '../kit/nature'
import { kerb, pavement, puddle, puddleLit, roadEdges, steps, tramAlong, wetCobbles } from '../kit/roads'
import { box, picture, shade } from '../paint'
import { BEACH_STEPS, RAILS, shoreAt, STREET_PICTURE, STRIPS } from './layout'

const { left: BEFORE, width: WIDE, height: TALL } = STREET_PICTURE
const LEFT = -BEFORE
const { pavement: FRONTS, road: ROAD, promenade: PROMENADE, railings: RAILINGS } = STRIPS

/** On the pavement, on the road, and by the sea. Lying water, and the lamp in the ones that have a lamp near enough. */
const PUDDLES: { x: number, y: number, width: number, height: number, isLit?: boolean }[] = [
  { x: 158, y: 190, width: 30, height: 9, isLit: true },
  { x: 214, y: 180, width: 26, height: 8, isLit: true },
  { x: 338, y: 186, width: 26, height: 8, isLit: true },
  { x: 548, y: 186, width: 32, height: 10, isLit: true },
  { x: 28, y: 218, width: 34, height: 10 },
  { x: 190, y: 226, width: 38, height: 10, isLit: true },
  { x: 288, y: 262, width: 30, height: 8 },
  { x: 506, y: 218, width: 34, height: 10, isLit: true },
  { x: 604, y: 260, width: 36, height: 9 },
  { x: 60, y: 300, width: 26, height: 8, isLit: true },
  { x: 366, y: 290, width: 32, height: 9, isLit: true },
  { x: 590, y: 292, width: 28, height: 9, isLit: true },
]

export function paintGround(brush: Brush) {
  grass(brush, LEFT, 0, WIDE, FRONTS)
  flowers(brush, LEFT, 0, WIDE, 150)
  trees(brush)
  allotmentsLane(brush)
  pavements(brush)
  road(brush)
  beach(brush)
  for (const { x, y, width, height } of PUDDLES)
    puddle(brush, x, y, width, height)
}

/** The ones with a lamp in them after dark. */
export const LIT_PUDDLES = PUDDLES.filter(({ isLit }) => isLit)

/** What shines in one of them. */
export function paintPuddleLit({ x, y, width, height }: typeof PUDDLES[number]) {
  return picture(width, height, (brush) => {
    brush.translate(-x, -y)
    puddleLit(brush, x, y, width, height)
  })
}

function put(brush: Brush, canvas: HTMLCanvasElement, x: number, feet: number) {
  brush.drawImage(canvas, x, feet - canvas.height)
}

function trees(brush: Brush) {
  for (const [x, feet, leaves] of [
    [-122, 92, 'green'],
    [-76, 118, 'lime'],
    [-44, 148, 'green'],
    [44, 50, 'green'],
    [164, 52, 'lime'],
    [214, 46, 'green'],
    [262, 56, 'green'],
    [312, 58, 'lime'],
    [346, 128, 'green'],
    [384, 118, 'blue'],
    [560, 58, 'green'],
    [604, 62, 'lime'],
    [790, 44, 'green'],
  ] as const)
    put(brush, paintTree(leaves), x, feet)
  put(brush, paintBush('pink'), -100, 152)
  put(brush, paintBush('white'), -24, 156)
}

/** Up between the post office and the greenhouse, through the gate, and away. */
function allotmentsLane(brush: Brush) {
  lanePath(brush, 96, 0, 32, FRONTS)
  softEdge(brush, 'grass', 'right', 96, 0, FRONTS)
  softEdge(brush, 'grass', 'left', 128, 0, FRONTS)
  // Past the gate there are hedges. Before it there is only the side of the post office, and dandelions.
  put(brush, paintHedgeDown(68), 78, 78)
  put(brush, paintHedgeDown(68), 128, 78)
  for (const [x, y] of [[92, 92], [130, 98], [93, 120], [129, 112]] as const) {
    box(brush, '#2F8A57', x, y, 1, 3)
    box(brush, '#FFE08A', x - 1, y - 2, 2, 2)
  }
}

/** What Len grows, behind a fence, on ground two strides deep. The path to the door is part of it. */
export function lensGarden(brush: Brush) {
  grass(brush, 269, 143, 86, 18)
  lanePath(brush, 288, 143, 16, 18)
  flowerBed(brush, 270, 144, 16, 'warm')
  flowerBed(brush, 306, 144, 48, 'mixed')
  put(brush, paintSunflower(2), 270, 158)
  put(brush, paintSunflower(1), 338, 158)
  fence(brush, 'picket', 269, 162, 19)
  fence(brush, 'picket', 304, 162, 50)
}

function pavements(brush: Brush) {
  pavement(brush, LEFT, FRONTS, WIDE, ROAD - FRONTS)
  damp(brush, FRONTS, ROAD - FRONTS)
  shade(brush, LEFT, FRONTS, WIDE, 2, 0.12)
  softEdge(brush, 'grass', 'below', LEFT, FRONTS, 124)
  pavement(brush, LEFT, PROMENADE, WIDE, 66)
  damp(brush, PROMENADE, 60)
}

/** It has only just stopped raining. Dark where it has not dried yet, and the sky lying in the flags where it has not run off. */
function damp(brush: Brush, y: number, height: number) {
  for (let spot = 0; spot < WIDE / 26; spot++) {
    const along = LEFT + spot * 26 + (spot * 17) % 23
    const down = y + 4 + (spot * 29) % Math.max(1, height - 16)
    const long = 16 + (spot * 11) % 18
    shade(brush, along + 2, down - 1, long - 4, 1, 0.07)
    shade(brush, along, down, long, 4, 0.07)
    shade(brush, along + 3, down + 4, long - 5, 1, 0.07)
    box(brush, 'rgba(223, 236, 246, 0.5)', along + 4, down + 1, Math.floor(long / 2), 1)
    box(brush, 'rgba(223, 236, 246, 0.5)', along + 8, down + 3, Math.floor(long / 4), 1)
  }
}

function road(brush: Brush) {
  wetCobbles(brush, LEFT, ROAD, WIDE, PROMENADE - ROAD)
  roadEdges(brush, LEFT, ROAD + 4, WIDE, PROMENADE - ROAD - 4)
  tramAlong(brush, LEFT, RAILS, WIDE)
  kerb(brush, LEFT, ROAD, WIDE)
}

/** The sand, as far as the sea, and the steps down to it. At the harbour end there is only the wall. */
function beach(brush: Brush) {
  sand(brush, LEFT, RAILINGS + 1, WIDE, TALL - RAILINGS - 1)
  for (let x = LEFT; x < LEFT + WIDE; x += 4) {
    // Wet, where the last wave was.
    box(brush, '#E2C684', x, shoreAt(x) - 5, 4, 14)
  }
  shade(brush, LEFT, RAILINGS + 1, WIDE, 3, 0.2)
  steps(brush, BEACH_STEPS.x, RAILINGS - 15, BEACH_STEPS.width, 20)
}
