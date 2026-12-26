import type { Brush } from '../paint'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, stamp, TEAL, YELLOW } from '../paint'

/** What stands on the beach. Each has its feet on the bottom row. */

/** One post of a groyne, 7 wide, cut off flat and gone green at the bottom. */
function post(brush: Brush, x: number, top: number, tall: number) {
  box(brush, PLUM, x, top, 7, tall)
  box(brush, '#8A6B4A', x + 1, top + 1, 5, tall - 1)
  box(brush, '#B98F5A', x + 1, top + 1, 5, 2)
  box(brush, '#A2784A', x + 1, top + 3, 1, tall - 4)
  box(brush, '#5B3F2F', x + 5, top + 3, 1, tall - 3)
}

/** Boards and posts from the dry sand out into the sea, going away from you: 16 by 112. The far end is the high end. */
export function paintGroyne() {
  const [width, height] = [18, 124]
  return picture(width, height, (brush) => {
    shade(brush, 12, 20, 5, height - 22)
    // The boards, seen from above and a bit from the side, stepping down as they go.
    for (let y = 14; y < height - 2; y++) {
      const step = Math.floor(y / 16)
      box(brush, PLUM, 5, y, 7, 1)
      box(brush, y % 16 === 0 ? '#5B3F2F' : y > 78 ? '#6F8460' : '#A2784A', 6, y, 4, 1)
      box(brush, y > 78 ? '#4A6E62' : '#7A5531', 10, y, 1, 1)
      if (scatter(step, y, 191) < 0.08)
        box(brush, '#C99A5B', 7, y, 2, 1)
    }
    for (let index = 0; index < 7; index++) {
      const y = index * 16
      post(brush, index % 2 === 0 ? 1 : 9, y, 20)
      if (y > 64)
        box(brush, '#4A6E62', (index % 2 === 0 ? 1 : 9) + 1, y + 12, 5, 8)
      if (y > 80)
        box(brush, '#D8F3F8', index % 2 === 0 ? 0 : 8, y + 19, 9, 1)
    }
  })
}

/** Two legs, and a board with two lines of writing on it that you have to be near to read. 20 by 26. */
export function paintTideBoard() {
  return picture(22, 27, (brush) => {
    shade(brush, 2, 24, 18, 3)
    for (const x of [4, 14])
      outlined(brush, '#8A6B4A', x, 12, 4, 14)
    outlined(brush, CREAM, 0, 0, 22, 16)
    box(brush, '#4F8FCB', 2, 2, 18, 3)
    box(brush, '#FFFFFF', 3, 3, 4, 1)
    box(brush, '#FFFFFF', 10, 3, 4, 1)
    for (const [y, wide] of [[7, 14], [9, 9], [11, 12], [13, 6]] as const)
      box(brush, '#33456E', 3, y, wide, 1)
  })
}

/** What is left of a boat: the keel, seven pairs of ribs, and a towel. 66 by 40. */
export function paintOldBoat() {
  return picture(68, 42, (brush) => {
    shade(brush, 2, 36, 64, 5)
    const ribs = [[4, 18], [13, 25], [22, 30], [31, 32], [40, 30], [49, 26], [58, 20]] as const
    // The far side, darker.
    for (const [x, tall] of ribs) {
      line(brush, PLUM, x + 3, 32 - tall + 2, x + 1, 30, 4)
      line(brush, '#6E4F38', x + 4, 32 - tall + 3, x + 2, 29, 2)
    }
    box(brush, PLUM, 2, 29, 64, 8)
    box(brush, '#8A6B4A', 3, 30, 62, 3)
    box(brush, '#6E4F38', 3, 33, 62, 3)
    box(brush, '#B98F5A', 5, 30, 40, 1)
    for (const [index, [x, tall]] of ribs.entries()) {
      if (index === 3)
        continue
      const top = 40 - tall
      line(brush, PLUM, x, top, x + 2, 36, 5)
      line(brush, '#A2784A', x + 1, top + 1, x + 3, 36, 3)
      line(brush, '#C99A5B', x + 1, top + 1, x + 3, 34)
    }
    // Somebody’s towel, on the best one.
    outlined(brush, CREAM, 46, 15, 13, 15)
    for (const y of [18, 22, 26])
      box(brush, TEAL, 47, y, 11, 2)
    // Half in the sand.
    for (const [x, wide] of [[0, 18], [26, 24], [54, 14]] as const) {
      oval(brush, '#E6CC8C', x, 35, wide, 6)
      oval(brush, '#F3DDA6', x + 1, 36, wide - 2, 6)
    }
  })
}

/** Nine stones, one on top of another. 14 by 30. */
export function paintStones() {
  return picture(16, 31, (brush) => {
    shade(brush, 1, 28, 14, 3)
    let feet = 30
    for (const [wide, tall, lean, tone] of [[14, 6, 0, 0], [12, 5, 1, 1], [11, 5, 0, 2], [9, 4, 1, 0], [8, 4, 0, 1], [6, 4, 1, 2], [5, 3, 0, 0], [4, 3, 0, 1], [3, 3, 0, 2]] as const) {
      const x = Math.floor((16 - wide) / 2) + lean
      roundThing(brush, ['#A9A5B8', '#CFC4B8', '#8E8AA0'][tone]!, x, feet - tall, wide, tall)
      box(brush, '#E1DCE8', x + 2, feet - tall + 1, Math.max(1, Math.floor(wide / 3)), 1)
      feet -= tall - 1
    }
  })
}

/** Mags’s little boat, side on, with its nose up the sand: 46 by 24. Its rope goes to a post. */
export function paintDinghy() {
  return picture(58, 27, (brush) => {
    outlined(brush, '#8A6B4A', 52, 4, 5, 18)
    box(brush, '#C99A5B', 53, 5, 3, 1)
    for (let x = 40; x < 53; x++)
      box(brush, '#A2784A', x, 9 + Math.round(3 * Math.sin((x - 40) / 13 * Math.PI)), 1, 1)
    dinghy(brush, 0, 4)
  })
}

/** 44 by 22: coral, with a cream rim, and M A G on the side. There was not room for the S. */
export function dinghy(brush: Brush, x: number, y: number) {
  for (let row = 0; row < 16; row++) {
    const inset = Math.floor(row * row / 26)
    box(brush, PLUM, x + inset, y + 4 + row, 44 - inset * 2, 1)
    if (row < 15)
      box(brush, row < 2 ? CREAM : row > 11 ? '#B23F3A' : CORAL, x + inset + 1, y + 4 + row, 42 - inset * 2, 1)
  }
  // The inside of it, and two seats.
  oval(brush, PLUM, x, y, 44, 9)
  oval(brush, CREAM, x + 1, y + 1, 42, 7)
  oval(brush, '#6E4F38', x + 3, y + 2, 38, 5)
  for (const seat of [11, 27]) {
    box(brush, PLUM, x + seat, y + 1, 6, 7)
    box(brush, '#C99A5B', x + seat + 1, y + 1, 4, 6)
  }
  stamp(brush, ['W...W..WW...WW', 'WW.WW.W..W.W..', 'W.W.W.WWWW.W.W', 'W...W.W..W.W.W', 'W...W.W..W..WW'], { W: CREAM }, x + 14, y + 11)
}

/** A gull in the air, 14 by 9, wings up and wings down. On its feet it is the one off the high street. */
const FLYING = [
  ['....G.....G...', '....GG...GG...', '.....GG.GG....', '.WW..GGGG.....', 'OKWWWWGGWWW...', '..WWWWWWWWGG..', '....WWWWW.....', '..............', '..............'],
  ['..............', '..............', '..............', '.WW...........', 'OKWWWWWWWWW...', '..WWWGGGWWGG..', '....GGWWGG....', '...GG...GG....', '...K.....K....'],
] as const

export function paintFlyingGull(frame: number) {
  return picture(16, 11, (brush) => {
    // Its outline first, all round, so it shows up over the sand and over the sea.
    for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]] as const)
      stamp(brush, FLYING[frame]!, { W: '#8B96AD', G: '#8B96AD', K: '#8B96AD', O: '#8B96AD' }, x, y)
    stamp(brush, FLYING[frame]!, { W: '#FFFFFF', G: '#A9B4C2', K: PLUM, O: YELLOW }, 1, 1)
  })
}
