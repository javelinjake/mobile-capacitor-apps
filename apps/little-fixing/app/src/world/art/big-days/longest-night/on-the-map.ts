import type { Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { TopId } from './lamp'
import { longestNightGame as game } from '@ld/little-fixing-core'
import { paintGlow } from '../../kit/glow'
import { box, CORAL, outlined, picture, PLUM, shade, YELLOW } from '../../paint'

/** What the Longest Night puts out: a jam jar with a candle in it for everybody on the tree, and one beside everything you ever mended. */

/** As big as the tree the month puts up, so that it goes exactly over it. */
export const TREE = { width: 46, height: 70 }

/** Twenty jars on the village’s own tree. The ones in `lit` have had their say. */
export function paintJarsOnTheTree(lit: readonly Who[]): HTMLCanvasElement {
  return picture(TREE.width, TREE.height, (brush) => {
    for (const [row, names] of game.ROWS.entries()) {
      const y = 15 + row * 10
      names.forEach((who, index) => {
        const x = Math.round(23 + (index - (names.length - 1) / 2) * (6.6 - row * 0.12)) - 2
        const isLit = lit.includes(who)
        box(brush, PLUM, x - 1, y - 1, 5, 6)
        box(brush, isLit ? '#FFE7A6' : '#5A67A6', x, y, 3, 4)
        box(brush, isLit ? CORAL : '#3A4478', x + 1, y + 2, 1, 2)
        if (isLit)
          box(brush, '#FFFFFF', x + 1, y + 1, 1, 1)
      })
    }
  })
}

/** The light off them after dark, over everything. */
export function paintJarsLit(lit: readonly Who[]): HTMLCanvasElement {
  const glow = paintGlow(8, 8, '#FFB75A', 0.6)
  return picture(TREE.width + 12, TREE.height + 12, (brush) => {
    for (const [row, names] of game.ROWS.entries()) {
      names.forEach((who, index) => {
        if (!lit.includes(who))
          return
        const [x, y] = [Math.round(29 + (index - (names.length - 1) / 2) * (6.6 - row * 0.12)), 23 + row * 10]
        brush.drawImage(glow, x - 8, y - 8)
        box(brush, '#FFF3C4', x - 1, y - 2, 2, 3)
      })
    }
  })
}

/** What you put on the top of it, as small as it looks from the pavement. 13 by 12. */
export function paintTopSmall(top: TopId): HTMLCanvasElement {
  const rows = top === 'star'
    ? ['......K......', '.....KYK.....', '.....KYK.....', 'KKKKKYWYKKKKK', 'KYYYYWWYYYYYK', '.KKYYWWYYYKK.', '...KYYYYYK...', '..KYYYYYYYK..', '..KYYKKKYYK..', '..KKK...KKK..']
    : ['.KK.......KK.', 'KRRK.K.K.KRRK', 'KRKK.KKK.KKRK', '.KRK.WRW.KRK.', '..KRKRRRKRK..', '...KRRLRRK...', '....KRLRK....', '...KKRLRKK...', '....KRRRK....', '...KRRRRRK...', '...KKKKKKK...']
  const colours: Record<string, string> = { K: PLUM, Y: YELLOW, W: '#FFFFFF', R: '#E0463A', L: '#FF8468' }
  return picture(13, rows.length, (brush) => {
    rows.forEach((row, y) => [...row].forEach((letter, x) => {
      const colour = colours[letter]
      if (colour)
        box(brush, colour, x, y, 1, 1)
    }))
  })
}

/** Under the sign: a stepladder, and a crate of matches, wire and luggage labels. 32 by 30. */
export function paintLadder(isOver: boolean): HTMLCanvasElement {
  return picture(32, 30, (brush) => {
    shade(brush, 1, 26, 30, 4, 0.3)
    const [wood, light] = ['#C08A54', '#E0B07A']
    // The back legs, then the front ones, and four steps.
    for (let row = 0; row < 24; row++) {
      box(brush, PLUM, 15 + Math.floor(row / 5), 4 + row, 3, 1)
      box(brush, '#7A4A33', 16 + Math.floor(row / 5), 4 + row, 1, 1)
    }
    for (const side of [0, 1]) {
      for (let row = 0; row < 25; row++) {
        const x = side === 0 ? 6 - Math.floor(row / 6) : 14 + Math.floor(row / 8)
        box(brush, PLUM, x - 1, 4 + row, 4, 1)
        box(brush, side === 0 ? light : wood, x, 4 + row, 2, 1)
      }
    }
    for (let step = 0; step < 4; step++)
      outlined(brush, light, 6 - step, 8 + step * 5, 10 + Math.floor(step * 1.6), 3)
    outlined(brush, wood, 4, 2, 13, 4)
    box(brush, light, 5, 3, 11, 1)
    // The crate, with a jar or two in it until they are all hung up.
    outlined(brush, '#8A5A3C', 20, 19, 12, 10)
    box(brush, '#B07C50', 21, 20, 10, 1)
    box(brush, '#5B3426', 21, 23, 10, 1)
    if (isOver) {
      cat(brush, 21, 12)
      return
    }
    for (const x of [21, 26]) {
      box(brush, PLUM, x, 14, 5, 6)
      box(brush, '#8E98D0', x + 1, 15, 3, 4)
      box(brush, '#E9E4FF', x + 1, 15, 1, 2)
    }
  })
}

/** Somebody has moved in to it. */
function cat(brush: Brush, x: number, y: number) {
  outlined(brush, '#E08A4A', x, y + 1, 10, 7)
  box(brush, PLUM, x, y - 1, 3, 2)
  box(brush, PLUM, x + 7, y - 1, 3, 2)
  box(brush, '#E08A4A', x + 1, y, 1, 2)
  box(brush, '#E08A4A', x + 8, y, 1, 2)
  box(brush, PLUM, x + 2, y + 4, 2, 1)
  box(brush, PLUM, x + 6, y + 4, 2, 1)
  box(brush, '#FFF3DC', x + 4, y + 5, 2, 2)
}

/** One on the ground beside something of yours, 7 by 9. */
export function paintJar(): HTMLCanvasElement {
  return picture(7, 9, (brush) => {
    box(brush, PLUM, 1, 0, 5, 1)
    outlined(brush, '#FFE7A6', 0, 1, 7, 8)
    box(brush, '#FFFFFF', 1, 2, 1, 3)
    box(brush, CORAL, 3, 4, 1, 1)
    box(brush, '#FFF9E0', 3, 5, 1, 3)
  })
}

/** How far it reaches, and the flame of it, which the dark would put out. */
export const JAR_GLOW = { across: 21, down: 16 }
export function paintJarGlow(): HTMLCanvasElement {
  const { across, down } = JAR_GLOW
  return picture(across * 2 + 1, down * 2 + 1, (brush) => {
    brush.drawImage(paintGlow(across, down, '#FFB75A', 0.72), 0, 0)
    box(brush, '#FFE7A6', across - 2, down - 2, 5, 6)
    box(brush, '#FFFFFF', across, down, 1, 3)
  })
}
