import type { Brush } from '../../paint'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { STONE, TIMBER } from './clock-tower'

/** Everything in the clock tower that moves, changes, or can be mended. The tower itself is in `clock-tower.ts`. */

/** The bell, 60 by 78, on a yoke. Its clapper leans on one side, or hangs in the middle on a collar and hums. */
export function paintBell(isMended: boolean) {
  return picture(60, 80, (brush) => {
    outlined(brush, TIMBER.deep, 14, 0, 32, 11)
    box(brush, TIMBER.main, 15, 1, 30, 3)
    for (const strap of [20, 36])
      outlined(brush, '#6B748A', strap, 0, 4, 16)
    // The clapper comes down out of it, so it goes in first.
    const [end, foot] = isMended ? [30, 72] : [45, 68]
    line(brush, PLUM, 30, 30, end, foot, 5)
    line(brush, '#98A1B3', 30, 30, end, foot, 2)
    roundThing(brush, '#6B748A', end - 6, foot - 5, 13, 13)
    box(brush, '#C9CED8', end - 3, foot - 3, 3, 3)
    for (let row = 0; row < 48; row++) {
      const flare = row < 6 ? 9 + row * 1.6 : row < 32 ? 18 + (row - 6) * 0.14 : 21.6 + (row - 32) ** 1.5 / 9
      const half = Math.round(flare)
      box(brush, PLUM, 30 - half - 1, 13 + row, half * 2 + 2, 1)
      box(brush, '#D79A3E', 30 - half, 13 + row, half * 2, 1)
      box(brush, '#F2C870', 30 - Math.round(half * 0.72), 13 + row, Math.round(half * 0.36), 1)
      box(brush, '#A8702A', 30 + Math.round(half * 0.4), 13 + row, Math.round(half * 0.6), 1)
    }
    for (const [y, half] of [[24, 20], [27, 20], [50, 27]] as const)
      box(brush, 'rgba(94, 58, 20, 0.6)', 30 - half, y, half * 2, 1)
    outlined(brush, '#F2C870', 0, 59, 60, 4)
    if (isMended) {
      outlined(brush, '#4B6BE0', 23, 60, 15, 6)
      box(brush, '#8FA3F6', 24, 61, 13, 1)
    }
    else {
      // Where it has been leaning.
      box(brush, '#8A5A3C', 47, 57, 6, 2)
    }
  })
}

/** Two pigeons on a beam, 36 by 26. They take turns to agree. */
export function paintPigeons(nod: string) {
  return picture(38, 26, (brush) => {
    outlined(brush, TIMBER.main, 0, 18, 38, 7)
    box(brush, TIMBER.light, 1, 19, 36, 1)
    for (const [bird, x] of [4, 21].entries()) {
      const down = nod === String(bird) ? 2 : 0
      roundThing(brush, '#8E99C0', x, 8, 14, 11)
      box(brush, '#A9B4D6', x + 3, 10, 6, 2)
      box(brush, '#5A5F8C', x + 7, 13, 5, 2)
      roundThing(brush, '#6E76A8', x + (bird === 0 ? 7 : -1), 2 + down, 8, 8)
      box(brush, '#48BDAA', x + (bird === 0 ? 8 : 1), 8 + down, 5, 1)
      box(brush, PLUM, x + (bird === 0 ? 11 : 2), 5 + down, 1, 1)
      box(brush, YELLOW, x + (bird === 0 ? 15 : -2), 6 + down, 2, 1)
      for (const leg of [x + 5, x + 9])
        box(brush, CORAL, leg, 18, 1, 1)
    }
  })
}

/** Slats, 32 by 72, and the railway through them. `passing` is what is going by just now. */
export function paintLouvres(passing: string) {
  return picture(32, 74, (brush) => {
    roundThing(brush, '#8C8070', 0, 0, 32, 28)
    outlined(brush, '#8C8070', 0, 13, 32, 61)
    oval(brush, PLUM, 3, 3, 26, 24)
    box(brush, PLUM, 3, 14, 26, 56)
    const [first, second] = passing === '0' ? ['#C6413B', '#FFE9A8'] : passing === '1' ? ['#FFE9A8', '#C6413B'] : ['#BFE4F2', '#BFE4F2']
    for (let slat = 0; slat < 8; slat++) {
      const y = 8 + slat * 8
      const inset = slat === 0 ? 4 : 0
      box(brush, first, 4 + inset, y, 12 - inset, 4)
      box(brush, second, 16, y, 12 - inset, 4)
      box(brush, '#A9805C', 4 + inset, y + 4, 24 - inset * 2, 3)
      box(brush, '#C99A5B', 4 + inset, y + 4, 24 - inset * 2, 1)
    }
  })
}

/** The window by the stairs, 30 by 48. It buzzes against a folded newspaper, or it does not. */
export function paintTowerWindow(look: string) {
  const isMended = look === 'mended'
  const along = look === 'right' ? 1 : 0
  return picture(30, 48, (brush) => {
    outlined(brush, '#EFE7DB', 1, 0, 28, 42)
    box(brush, '#3A3458', 4, 3, 22, 36)
    outlined(brush, '#48BDAA', 5 + along, 4, 19, 34)
    box(brush, '#A3D8F2', 8 + along, 7, 13, 28)
    box(brush, '#6DB85C', 8 + along, 26, 13, 9)
    box(brush, '#C9CED8', 8 + along, 28, 13, 1)
    box(brush, '#FFFFFF', 10 + along, 9, 2, 8)
    box(brush, '#48BDAA', 14 + along, 5, 2, 32)
    outlined(brush, '#EFE7DB', 0, 40, 30, 7)
    if (isMended) {
      for (const [x, y] of [[4, 3], [20, 3], [4, 33], [20, 33]] as const) {
        outlined(brush, YELLOW, x, y, 6, 6)
        box(brush, '#FFE09A', x + 1, y + 1, 4, 1)
      }
      return
    }
    // Seven across is still blank.
    outlined(brush, CREAM, 18, 18, 10, 14)
    for (let row = 0; row < 5; row++) {
      for (let square = 0; square < 4; square++)
        box(brush, (row * 3 + square) % 3 === 0 ? PLUM : '#D8C9AC', 19 + square * 2, 20 + row * 2, 1, 1)
    }
  })
}

/** Every wheel polished, in a frame you could stand in, 52 by 52. `turn` is 0 to 3. */
export function paintWorks(turn: number) {
  return picture(56, 52, (brush) => {
    shade(brush, 0, 48, 54, 4)
    for (const post of [2, 47])
      outlined(brush, '#2F8A57', post, 6, 6, 44)
    outlined(brush, '#2F8A57', 0, 42, 55, 7)
    outlined(brush, '#2F8A57', 0, 6, 55, 5)
    box(brush, '#48B06E', 1, 7, 53, 1)
    wheel(brush, 17, 28, 13, 12, turn)
    wheel(brush, 36, 21, 8, 8, -turn)
    wheel(brush, 40, 36, 6, 6, turn)
    // The winding handle, out at the front.
    line(brush, PLUM, 17, 28, 9, 38, 3)
    line(brush, '#C9CED8', 17, 28, 9, 38)
    outlined(brush, CORAL, 5, 36, 6, 6)
    box(brush, '#E9B13F', 25, 0, 5, 7)
    outlined(brush, '#E9B13F', 22, 1, 11, 4)
  })
}

function wheel(brush: Brush, x: number, y: number, reach: number, teeth: number, turn: number) {
  for (let tooth = 0; tooth < teeth; tooth++) {
    const angle = (tooth + turn / 4) / teeth * Math.PI * 2
    box(brush, PLUM, Math.round(x + Math.cos(angle) * reach) - 1, Math.round(y + Math.sin(angle) * reach) - 1, 4, 4)
    box(brush, '#C1902E', Math.round(x + Math.cos(angle) * reach), Math.round(y + Math.sin(angle) * reach), 2, 2)
  }
  roundThing(brush, '#E9B13F', x - reach + 1, y - reach + 1, reach * 2 - 1, reach * 2 - 1)
  oval(brush, STONE.dark, x - reach + 4, y - reach + 4, reach * 2 - 7, reach * 2 - 7)
  for (let spoke = 0; spoke < 4; spoke++) {
    const angle = (spoke / 4 + turn / 4 / teeth) * Math.PI * 2
    line(brush, '#E9B13F', x, y, Math.round(x + Math.cos(angle) * (reach - 2)), Math.round(y + Math.sin(angle) * (reach - 2)), 2)
  }
  box(brush, PLUM, x - 1, y - 1, 3, 3)
}

/** The little table with the drawer in it, 24 by 32: three bits under a handkerchief, or an ear trumpet. */
export function paintTrumpetTable(isMended: boolean) {
  return picture(24, 38, (brush) => {
    shade(brush, 1, 34, 20, 4)
    for (const leg of [2, 17])
      outlined(brush, '#8A5A3C', leg, 23, 4, 13)
    outlined(brush, '#A2683A', 0, 14, 23, 4)
    outlined(brush, '#A2683A', 1, 17, 21, 8)
    box(brush, '#FFE08A', 10, 20, 3, 2)
    if (isMended) {
      // Standing on its bell, with the small end up where you want it.
      line(brush, PLUM, 5, 2, 12, 7, 5)
      line(brush, CORAL, 5, 2, 12, 7, 2)
      for (let row = 0; row < 8; row++) {
        const half = 2 + Math.round(row * row / 9)
        box(brush, PLUM, 12 - half, 6 + row, half * 2 + 2, 1)
        box(brush, CORAL, 13 - half, 6 + row, half * 2, 1)
        box(brush, '#F78E7C', 13 - half, 6 + row, 2, 1)
      }
      box(brush, PLUM, 5, 14, 16, 1)
      return
    }
    // The drawer is open, and it has been tucked in.
    outlined(brush, '#C99A5B', 0, 19, 23, 9)
    box(brush, '#5B3426', 2, 20, 19, 4)
    for (const [x, colour] of [[3, '#E9B13F'], [8, '#C1902E'], [16, '#E9B13F']] as const)
      outlined(brush, colour, x, 17, 5, 5)
    outlined(brush, CREAM, 5, 16, 13, 6)
    for (const x of [7, 10, 13, 16])
      box(brush, '#8FA3E8', x, 17, 1, 4)
  })
}

/** One tick for every morning, 24 by 32, and all the other years under it. */
export function paintCalendar() {
  return picture(26, 32, (brush) => {
    outlined(brush, '#8A5A3C', 11, 0, 3, 3)
    for (const deep of [4, 2, 0])
      outlined(brush, deep === 0 ? CREAM : '#E2D2B4', deep, 2 + deep, 22, 26)
    box(brush, CORAL, 1, 3, 20, 6)
    for (let day = 0; day < 20; day++) {
      const [x, y] = [3 + day % 5 * 4, 12 + Math.floor(day / 5) * 4]
      box(brush, '#4B6BE0', x, y + 1, 1, 1)
      box(brush, '#4B6BE0', x + 1, y, 1, 1)
    }
  })
}

/** The rope where it comes through the ceiling, 24 by 70. Off its guide it saws at the boards, and there is a heap to show for it. */
export function paintBellRope(look: string) {
  const isMended = look.startsWith('mended')
  const up = look.endsWith('1') ? 2 : 0
  return picture(24, 72, (brush) => {
    const x = isMended ? 11 : 15
    outlined(brush, '#3E2A3A', 5, 0, isMended ? 14 : 18, 4)
    if (!isMended) {
      box(brush, '#F0C091', 17, 0, 6, 3)
      for (const [far, tall] of [[5, 5], [3, 3], [1, 2]] as const)
        oval(brush, '#E8C98A', 9 + (5 - far) - 4, 72 - tall - 2, far * 2 + 6, tall + 2)
      for (const [speckX, y] of [[18, 14 + up * 3], [12, 34 + up * 2], [19, 50]] as const)
        box(brush, '#F0D9A8', speckX, y, 1, 1)
    }
    box(brush, PLUM, x - 1, 0, 3, 56)
    for (let y = 0; y < 56; y++)
      box(brush, (y + up) % 4 < 2 ? '#D9B47C' : '#F0D9A8', x, y, 1, 1)
    // The end of it is red and white, for getting hold of.
    outlined(brush, CORAL, x - 2, 44 - up, 5, 14)
    for (const stripe of [47, 51, 55])
      box(brush, CREAM, x - 1, stripe - up, 3, 2)
    if (isMended) {
      outlined(brush, '#FFF3DC', 5, 2, 14, 8)
      box(brush, '#FFFFFF', 6, 3, 12, 2)
      box(brush, '#D8C9AC', 6, 7, 12, 2)
      box(brush, PLUM, x - 1, 0, 3, 3)
    }
  })
}

/** Two stones on two chains, 26 by 84. They start the day at the top. `down` is how far they have come, from 0 to 1. */
export function paintWeights(down: number) {
  return picture(26, 72, (brush) => {
    for (const [x, late] of [[2, 0], [14, 6]] as const) {
      const y = Math.round(4 + down * 40) + late - 6
      for (let link = 0; link < y + 4; link += 4)
        outlined(brush, '#98A1B3', x + 3, link, 4, 5)
      outlined(brush, '#6B748A', x + 2, y + 2, 6, 5)
      roundThing(brush, '#A9A0B0', x - 1, y + 6, 12, 20)
      box(brush, '#CAC1CC', x + 1, y + 9, 3, 10)
    }
  })
}

/** Cyril’s, 20 by 14: one leaning on the other, or both standing up straight. */
export function paintBoots(areBothIn: boolean) {
  return picture(22, 16, (brush) => {
    shade(brush, 0, 13, 21, 3)
    for (const [x, lean] of [[1, 0], [11, areBothIn ? 0 : 2]] as const) {
      outlined(brush, '#6E4530', x + lean, 1, 6, 9)
      outlined(brush, '#6E4530', x, 8, 10, 6)
      box(brush, '#8A5A3C', x + 1 + lean, 2, 1, 8)
      box(brush, CORAL, x + 2 + lean, 4, 3, 1)
      box(brush, PLUM, x, 13, 10, 1)
    }
  })
}

/** His dad, with a hand to his ear, 22 by 26. */
export function paintPhotograph() {
  return picture(22, 26, (brush) => {
    outlined(brush, '#E9B13F', 0, 0, 22, 26)
    box(brush, '#C1902E', 1, 24, 20, 1)
    outlined(brush, '#E8DCC2', 3, 3, 16, 20)
    box(brush, '#C7B797', 4, 15, 14, 7)
    roundThing(brush, '#8A7458', 13, 5, 6, 6)
    outlined(brush, '#6E5A42', 6, 13, 8, 9)
    roundThing(brush, '#D9C7A4', 6, 6, 8, 8)
    box(brush, '#6E5A42', 6, 6, 8, 2)
    box(brush, PLUM, 9, 9, 1, 1)
    box(brush, PLUM, 11, 9, 1, 1)
    outlined(brush, '#D9C7A4', 4, 9, 4, 4)
  })
}
