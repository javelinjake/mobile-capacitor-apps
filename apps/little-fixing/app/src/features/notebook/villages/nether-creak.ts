import type { Brush } from '@/world/art/paint'
import { TONES } from '@/world/art/kit/colours'
import { line, oval, roundThing } from '@/world/art/kit/shapes'
import { snowAlong } from '@/world/art/kit/snow'
import { WALLS } from '@/world/art/kit/walls'
import { box, CREAM, outlined, PLUM, TEAL, YELLOW } from '@/world/art/paint'
import { POND } from '@/world/art/villages/nether-creak/layout'
import { paintTree } from '../map-buildings'

/** A pond with somebody on each side of it, and a very small ferry. */
export function netherCreak(brush: Brush, x: number, ground: number) {
  paintTree(brush, x - 66, ground - 6)
  paintTree(brush, x + 72, ground - 4)
  paintTree(brush, x - 4, ground - 18)
  oval(brush, TONES.green.shade, x - 38, ground - 16, 78, 24)
  oval(brush, PLUM, x - 36, ground - 15, 74, 21)
  oval(brush, POND.deep, x - 35, ground - 14, 72, 19)
  for (const [across, down, wide] of [[-20, -9, 12], [10, -6, 16], [-12, 0, 18]] as const)
    box(brush, POND.light, x + across, ground + down, wide, 1)
  // The rope, and what is on it.
  line(brush, CREAM, x - 32, ground - 6, x + 32, ground - 6)
  outlined(brush, TONES.coral.main, x - 10, ground - 8, 17, 7)
  box(brush, YELLOW, x - 9, ground - 7, 15, 1)
  ferryHouse(brush, x - 46, ground + 2)
  mill(brush, x + 48, ground + 3)
}

/** Under an upside-down boat. */
function ferryHouse(brush: Brush, x: number, ground: number) {
  outlined(brush, WALLS.mint.face, x - 11, ground - 13, 23, 13)
  box(brush, TONES.navy.main, x - 2, ground - 8, 5, 8)
  for (let row = 0; row < 11; row++) {
    const half = Math.round(15 * (1 - ((11 - row) / 11) ** 2.6 * 0.4))
    box(brush, PLUM, x - half - 1, ground - 24 + row, half * 2 + 3, 1)
    if (row > 0)
      box(brush, row % 4 === 3 ? TONES.blue.shade : TONES.blue.main, x - half, ground - 24 + row, half * 2 + 1, 1)
  }
  snowAlong(brush, x - 9, ground - 23, 19, 3)
}

function mill(brush: Brush, x: number, ground: number) {
  outlined(brush, WALLS.cream.face, x - 11, ground - 32, 24, 32)
  box(brush, WALLS.stone.gap, x - 10, ground - 11, 22, 10)
  box(brush, TONES.teal.main, x, ground - 9, 5, 8)
  for (const [across, down] of [[-6, -28], [5, -28], [5, -19]] as const)
    box(brush, POND.pane, x + across, ground + down, 4, 4)
  for (let row = 0; row < 12; row++) {
    const half = 7 + Math.round(row * 0.6)
    box(brush, PLUM, x + 1 - half - 1, ground - 43 + row, half * 2 + 2, 1)
    if (row > 0)
      box(brush, POND.tiles, x + 1 - half, ground - 43 + row, half * 2, 1)
  }
  snowAlong(brush, x - 6, ground - 42, 14, 3)
  // The flag that did it.
  box(brush, PLUM, x + 6, ground - 56, 1, 14)
  outlined(brush, TEAL, x + 7, ground - 56, 9, 7)
  const [wheelX, wheelY] = [x - 14, ground - 13]
  roundThing(brush, TONES.chestnut.shade, wheelX - 11, wheelY - 11, 23, 23)
  oval(brush, POND.deep, wheelX - 7, wheelY - 7, 15, 15)
  for (let spoke = 0; spoke < 4; spoke++) {
    const angle = spoke * Math.PI / 4
    line(brush, TONES.chestnut.main, wheelX - Math.cos(angle) * 9, wheelY - Math.sin(angle) * 9, wheelX + Math.cos(angle) * 9, wheelY + Math.sin(angle) * 9)
  }
  roundThing(brush, YELLOW, wheelX - 2, wheelY - 2, 5, 5)
}
