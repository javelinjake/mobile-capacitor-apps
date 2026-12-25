import type { Brush } from '@/world/art/paint'
import { INK } from '@/world/art/icons/ink'
import { TONES } from '@/world/art/kit/colours'
import { line, oval, roundThing } from '@/world/art/kit/shapes'
import { WALLS } from '@/world/art/kit/walls'
import { box, CORAL, CREAM, outlined, PLUM } from '@/world/art/paint'
import { paintHouse, paintTree } from '../map-buildings'

const BRICK = { face: '#B96A6E', dark: '#8F4F5C' }
const ARCH = { wide: 26, tall: 26 }

/** The viaduct right across, with the clock tower in front of it and the tea room tucked in beside that. */
export function muchRattling(brush: Brush, x: number, ground: number) {
  const top = ground - 40
  outlined(brush, BRICK.face, x - 260, top, 520, 40)
  box(brush, CREAM, x - 259, top + 1, 518, 2)
  box(brush, BRICK.dark, x - 259, top + 5, 518, 1)
  for (let arch = -10; arch < 10; arch++) {
    const left = x + 4 + arch * ARCH.wide
    roundThing(brush, TONES.green.light, left, ground - ARCH.tall - 4, 20, 20)
    box(brush, PLUM, left, ground - ARCH.tall + 6, 20, 25)
    box(brush, TONES.green.light, left + 1, ground - ARCH.tall + 5, 18, 25)
  }
  paintTree(brush, x - 58, ground + 2)
  paintTree(brush, x + 62, ground + 3)
  paintHouse(brush, x - 27, ground + 4, { roof: 'coral', wall: 'cream', door: CORAL, width: 26 })
  tower(brush, x + 4, ground + 4)
}

/** Taller than the trains, with a face on it. */
function tower(brush: Brush, x: number, ground: number) {
  outlined(brush, WALLS.stone.face, x - 9, ground - 42, 19, 42)
  for (let row = 0; row < 14; row++)
    box(brush, PLUM, x - Math.ceil(row * 0.8) - 1, ground - 56 + row, Math.ceil(row * 0.8) * 2 + 3, 1)
  for (let row = 1; row < 13; row++)
    box(brush, INK.w ?? TONES.steel.shade, x - Math.ceil(row * 0.8), ground - 56 + row, Math.ceil(row * 0.8) * 2 + 1, 1)
  roundThing(brush, TONES.brass.main, x - 7, ground - 34, 15, 15)
  oval(brush, CREAM, x - 5, ground - 32, 11, 11)
  line(brush, PLUM, x, ground - 27, x, ground - 31)
  line(brush, PLUM, x, ground - 27, x + 3, ground - 27)
  box(brush, TONES.navy.main, x - 2, ground - 9, 5, 9)
}
