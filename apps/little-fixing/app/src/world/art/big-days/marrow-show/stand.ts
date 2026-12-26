import type { Grower, marrowGame, Save } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { wordsWide, write } from '../../kit/letters'
import { oval } from '../../kit/shapes'
import { box, CREAM, outlined, PLUM, YELLOW } from '../../paint'
import { drawMarrow, drawRosette, PIECES } from './marrow'
import { paintAllotment, standBehind } from './show'

/** All six at once, on two steps with a cloth on, for the rosettes and for whatever happens after the rosettes. */

export interface StandPlan {
  width: number
  height: number
  /** What each row is lying on. */
  rows: readonly [number, number]
  cell: number
  scale: number
}

export const ACROSS = 3
export function planStand(width: number, height: number): StandPlan {
  const front = height - 16
  const step = Math.min(52, Math.round((height - 44) * 0.5))
  return { width, height, rows: [front - step, front], cell: width / ACROSS, scale: Math.min(0.13, (width / ACROSS - 13) / 520) }
}

const cellOf = ({ cell, rows }: StandPlan, at: number) => ({ middle: Math.round(cell * (at % ACROSS + 0.5)), base: rows[at < ACROSS ? 0 : 1]! })

/** Which one that is, for a finger. */
export function marrowAt({ rows, cell }: StandPlan, x: number, y: number): number {
  return Math.min(ACROSS - 1, Math.max(0, Math.floor(x / cell))) + (y > rows[0] + 13 ? ACROSS : 0)
}

export interface OnTheStand {
  show: marrowGame.Show
  /** First, second and third, by their places along the table. */
  rosettes: readonly number[]
  marked: readonly number[]
  /** The arrows are on this one. */
  at: number | null
  /** Whatever has come off already, and what is coming off now, from 0 to 1. */
  gone: readonly number[]
  going: { at: number, through: number } | null
  /** One that has been cut in half, to see. */
  cut: number | null
  clock: number
  /** They are all enjoying themselves. */
  isLively: boolean
}

export function createStandPainter(plan: StandPlan, save: Save) {
  const { width, height, rows, scale } = plan
  const behind = paintAllotment(width, height, save)

  return (brush: Brush, shown: OnTheStand) => {
    const { show, rosettes, marked, at: here, gone, going, cut, clock, isLively } = shown
    brush.drawImage(behind, 0, 0)
    show.forEach(({ who }, at) => {
      const hop = isLively && Math.sin(clock * 10 + at * 1.9) > 0.35 ? 2 : 0
      standBehind(brush, who, width * (at + 0.5) / show.length, rows[0] - 6 + (at % 2) * 3, { isLooking: true, up: hop })
    })
    drawSteps(brush, plan)
    show.forEach((marrow, at) => {
      const { middle, base } = cellOf(plan, at)
      const isOff = gone.includes(at) || going?.at === at
      const sizes = isOff && marrow.helped ? marrow.helped.really : marrow.sizes
      const long = Math.round(sizes.length * scale)
      const left = middle - Math.round(long / 2) + 1
      box(brush, 'rgba(32, 18, 58, 0.22)', left + 1, base - 1, long - 2, 3)
      if (cut === at)
        drawCut(brush, marrow, left, base, scale)
      else
        drawMarrow(brush, marrow.who as Grower, sizes, left, base, scale)
      drawName(brush, marrow.who, middle, base + 4, marked.includes(at))
      const place = rosettes.indexOf(at)
      if (place >= 0)
        drawRosette(brush, place, middle + Math.round(plan.cell * 0.3), base - 9)
    })
    if (here !== null)
      drawPointer(brush, plan, show, here, Math.sin(clock * 5) > 0 ? 1 : 0)
    if (going)
      drawPiece(brush, plan, show, going)
  }
}

function drawSteps(brush: Brush, { width, height, rows: [back, front] }: StandPlan) {
  for (const [top, foot, shadow] of [[back - 5, front - 5, '#E4DAEC'], [front - 5, height, '#E4DAEC']] as const) {
    box(brush, PLUM, 0, top - 1, width, 1)
    box(brush, '#FFFFFF', 0, top, width, 8)
    box(brush, shadow, 0, top + 8, width, foot - top - 8)
    box(brush, '#CFC3DC', 0, top + 8, width, 1)
  }
}

function drawName(brush: Brush, words: string, middle: number, y: number, isMarked: boolean) {
  const wide = wordsWide(words) + (isMarked ? 11 : 4)
  const x = middle - Math.floor(wide / 2)
  box(brush, isMarked ? YELLOW : CREAM, x, y, wide, 9)
  write(brush, words, x + 2, y + 2, PLUM)
  if (isMarked)
    write(brush, '?', x + wide - 6, y + 2, PLUM)
}

/** Down at the one you are on. */
function drawPointer(brush: Brush, plan: StandPlan, show: marrowGame.Show, at: number, bob: number) {
  const { middle, base } = cellOf(plan, at)
  const y = base - Math.round(show[at]!.sizes.middle * plan.scale) - 11 - bob
  for (let row = 0; row < 7; row++) {
    box(brush, PLUM, middle - 6 + row, y + row, 13 - row * 2, 2)
    if (row < 6)
      box(brush, YELLOW, middle - 5 + row, y + row + (row === 0 ? 1 : 0), 11 - row * 2, 1)
  }
}

/** Two halves, and it is the same colour all the way through. */
function drawCut(brush: Brush, { who, sizes }: marrowGame.Marrow, left: number, base: number, scale: number) {
  const half = { ...sizes, length: sizes.length * 0.46 }
  const long = Math.round(half.length * scale)
  drawMarrow(brush, who as Grower, half, left - 2, base, scale)
  const [wide, tall] = [Math.max(6, Math.round(sizes.middle * scale * 0.7)), Math.round(sizes.middle * scale)]
  for (const x of [left + long + 1, left + long + wide + 4]) {
    oval(brush, PLUM, x, base - tall - 1, wide + 2, tall + 2)
    oval(brush, '#F1F0C4', x + 1, base - tall, wide, tall)
    oval(brush, '#DDE2A0', x + 3, base - tall + 3, Math.max(2, wide - 4), Math.max(2, tall - 6))
  }
}

/** Over the sheds, on to the grass, or off like a sock. */
function drawPiece(brush: Brush, plan: StandPlan, show: marrowGame.Show, { at, through }: { at: number, through: number }) {
  const { helped } = show[at]!
  if (!helped)
    return
  const { middle, base } = cellOf(plan, at)
  const half = helped.really.length * plan.scale / 2
  const up = base - helped.really.middle * plan.scale / 2
  const [x, y] = {
    bung: [middle + half - through * (middle + half + 14), up - Math.sin(Math.PI * Math.min(1, through * 0.8)) * (up + 4)],
    filler: [middle + 6 + through * 9, up - 6 + 30 * through * through],
    sleeve: [middle - half - through * 14, up + 26 * through * through],
  }[helped.how] as [number, number]
  PIECES[helped.how](brush, Math.round(x), Math.round(y))
}
