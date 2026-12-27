import type { Brush } from '@/world/art/paint'
import { TONES } from '@/world/art/kit/colours'
import { line, oval } from '@/world/art/kit/shapes'
import { snowAlong } from '@/world/art/kit/snow'
import { WALLS } from '@/world/art/kit/walls'
import { box, CREAM, outlined, PLUM, YELLOW } from '@/world/art/paint'
import { HIGH } from '@/world/art/villages/great-wobbling/layout'
import { paintTree } from '../map-buildings'

/** Three decks on stilts against a mountain, with a very small cable car. The one by itself, on the right, is a bit lower. */
export function greatWobbling(brush: Brush, x: number, ground: number) {
  mountain(brush, x - 34, ground - 2, 44, 46)
  mountain(brush, x + 34, ground - 2, 56, 62)
  paintTree(brush, x - 72, ground - 2)
  paintTree(brush, x + 86, ground - 2)
  // Up to the top, and what is on its way there.
  line(brush, PLUM, x + 33, ground - 27, x + 37, ground - 60)
  outlined(brush, TONES.coral.main, x + 29, ground - 46, 11, 10)
  box(brush, CREAM, x + 31, ground - 44, 7, 3)
  oval(brush, HIGH.haze, x - 60, ground - 6, 124, 12)
  for (const [index, left] of [-54, -17, 20].entries()) {
    const top = ground - 14 + index
    for (const leg of [3, 14, 26])
      line(brush, TONES.chestnut.shade, x + left + leg, top + 5, x + left + leg + 1, ground + 6, 2)
    outlined(brush, HIGH.deck, x + left, top, 31, 6)
    box(brush, TONES.honey.light, x + left + 1, top + 1, 29, 1)
    if (index < 2)
      box(brush, TONES.chestnut.main, x + left + 31, top + 2, 6, 2)
  }
  railcar(brush, x - 50, ground - 14)
  cafe(brush, x - 13, ground - 13)
  for (const post of [23, 45])
    box(brush, PLUM, x + post, ground - 27, 2, 15)
  box(brush, TONES.chestnut.main, x + 22, ground - 28, 26, 3)
}

function mountain(brush: Brush, x: number, ground: number, half: number, tall: number) {
  for (let row = 0; row < tall; row++) {
    const wide = Math.round(row / tall * half) + (row % 5 < 2 ? 1 : 0)
    const isSnow = row < tall * 0.36 + (row % 3)
    box(brush, PLUM, x - wide - 1, ground - tall + row, wide * 2 + 2, 1)
    box(brush, isSnow ? HIGH.snow : HIGH.rockLight, x - wide, ground - tall + row, wide, 1)
    box(brush, isSnow ? HIGH.snowShade : HIGH.rockShade, x, ground - tall + row, wide, 1)
  }
}

function railcar(brush: Brush, x: number, feet: number) {
  outlined(brush, TONES.green.main, x, feet - 10, 24, 10)
  box(brush, CREAM, x + 1, feet - 9, 22, 4)
  for (const pane of [3, 9, 15])
    box(brush, TONES.navy.main, x + pane, feet - 8, 4, 3)
}

function cafe(brush: Brush, x: number, feet: number) {
  outlined(brush, WALLS.cream.face, x, feet - 13, 23, 13)
  box(brush, TONES.teal.main, x + 9, feet - 7, 4, 7)
  outlined(brush, TONES.coral.shade, x - 2, feet - 19, 27, 7)
  snowAlong(brush, x, feet - 18, 23, 2)
  // The bubble is at one end.
  outlined(brush, YELLOW, x + 3, feet - 13, 17, 4)
  box(brush, TONES.green.light, x + 8, feet - 12, 7, 2)
  box(brush, CREAM, x + 8, feet - 12, 2, 2)
}
