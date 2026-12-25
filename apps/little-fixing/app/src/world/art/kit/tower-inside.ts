import type { Brush } from '../paint'
import type { Look } from './looks'
import { box, CORAL, outlined, PLUM, scatter, shade } from '../paint'
import { PAPERS } from './papers'
import { line, roundThing } from './shapes'

/** Inside the lighthouse, the one place seen from the side. People walk along the top of a ledge and up the steps. */

const OUTER = { main: '#9B555E', light: '#B0666B', dark: '#7F434F' }
const TIMBER = { light: '#C98B62', main: '#8A5A3C', dark: '#6E4530' }
const RAIL = { light: '#6FA9E0', main: '#3F6FC0' }

/** One stretch of the tower: pale stone inside, and the thickness of the wall cut through at both sides, `cut` wide each. */
export function towerWalls(brush: Brush, x: number, y: number, wide: number, tall: number, { cut = 22, inside = PAPERS.stone }: { cut?: number, inside?: Look } = {}) {
  for (const left of [x, x + wide - cut]) {
    box(brush, OUTER.main, left, y, cut, tall)
    for (let row = 0; row * 10 < tall; row++) {
      const top = y + row * 10
      const high = Math.min(10, tall - row * 10)
      box(brush, OUTER.dark, left, top, cut, 1)
      const seam = row % 2 === 0 ? 14 : 6
      box(brush, OUTER.dark, left + seam, top, 1, high)
      if (scatter(left, row, 171) > 0.7)
        box(brush, OUTER.light, left + seam + 1, top + 1, cut - seam - 1, Math.max(0, high - 1))
    }
  }
  inside(brush, x + cut, y, wide - cut * 2, tall)
  box(brush, PLUM, x + cut - 1, y, 2, tall)
  box(brush, PLUM, x + wide - cut - 1, y, 2, tall)
  // The wall curves away, so it is darker at both sides.
  shade(brush, x + cut + 1, y, 5, tall, 0.12)
  shade(brush, x + wide - cut - 6, y, 5, tall, 0.12)
}

/** A floor to walk along, any width by 14. Feet go 2 below `y`, on the lit edge. */
export function ledge(brush: Brush, x: number, y: number, wide: number) {
  outlined(brush, TIMBER.main, x, y, wide, 14)
  box(brush, TIMBER.light, x + 1, y + 1, wide - 2, 3)
  box(brush, TIMBER.dark, x + 1, y + 10, wide - 2, 3)
  for (let seam = 13; seam < wide - 4; seam += 26)
    box(brush, TIMBER.dark, x + seam, y + 4, 1, 9)
}

const STEP = { along: 9, up: 10, size: 11 }

/** How much room so many steps take: 9 along and 10 up for each, and 2 more. */
export const stepsRoom = (count: number) => ({ width: count * STEP.along + 2, height: count * STEP.up + 1 })

/**
 * Steps with a handrail, from `x`, `feet` (the bottom outside corner of the lowest) up to the right, or to the left.
 * Each is 11 square. Somebody on step n stands with their feet 10 * n above `feet`.
 */
export function steps(brush: Brush, x: number, feet: number, count: number, { goes = 'right' }: { goes?: 'left' | 'right' } = {}) {
  const way = goes === 'right' ? 1 : -1
  const middleOf = (step: number) => x + way * (step * STEP.along + 5)
  for (let step = 0; step < count; step++) {
    const middle = middleOf(step)
    const top = feet - (step + 1) * STEP.up - 1
    box(brush, PLUM, middle, top - 12, 1, 13)
    outlined(brush, TIMBER.main, middle - 5, top, STEP.size, STEP.size)
    box(brush, TIMBER.light, middle - 4, top + 1, 9, 3)
    box(brush, TIMBER.dark, middle - 4, top + 8, 9, 2)
  }
  const from = { x: middleOf(-0.5), y: feet - STEP.up / 2 - 13 }
  const to = { x: middleOf(count - 0.5), y: feet - (count + 0.5) * STEP.up - 13 }
  line(brush, PLUM, from.x, from.y, to.x, to.y, 3)
  line(brush, RAIL.main, from.x, from.y, to.x, to.y, 2)
  line(brush, RAIL.light, from.x, from.y - 1, to.x, to.y - 1, 1)
}

/** The lighthouse's own door from the inside, 18 by 32, round at the top. */
export function towerDoor(brush: Brush, x: number, y: number, { hasHandle = true }: { hasHandle?: boolean } = {}) {
  roundThing(brush, CORAL, x, y, 18, 18)
  outlined(brush, CORAL, x, y + 8, 18, 24)
  box(brush, CORAL, x + 1, y + 7, 16, 4)
  for (const board of [6, 11])
    box(brush, '#B23F3A', x + board, y + 2, 1, 29)
  box(brush, '#F78E7C', x + 2, y + 6, 1, 24)
  if (hasHandle)
    outlined(brush, '#FFE08A', x + 12, y + 17, 5, 4)
  else
    box(brush, PLUM, x + 13, y + 18, 2, 2)
}
