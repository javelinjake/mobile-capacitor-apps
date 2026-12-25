import type { Brush } from '../paint'
import { windowOn } from '../kit/openings'
import { roof } from '../kit/roofs'
import { line } from '../kit/shapes'
import { wall } from '../kit/walls'
import { box, CORAL, outlined, PLUM, shade } from '../paint'

/** Fitz's shed with the workbench beside it, and Joyce's shed, which is mostly for cups. All painted straight on to the ground. */

const BOARDS = { face: '#A2784A', dark: '#8A633A', light: '#B98F5A' }

/** Upright boards of different widths, dark in the gaps. */
function boarded(brush: Brush, x: number, y: number, width: number, height: number) {
  box(brush, PLUM, x, y, width, height)
  box(brush, BOARDS.face, x + 1, y, width - 2, height - 1)
  for (let board = x + 1, index = 0; board < x + width - 1; index++) {
    const wide = [7, 6, 8, 7][index % 4]!
    if (index % 3 === 1)
      box(brush, BOARDS.light, board, y, Math.min(wide, x + width - 1 - board), height - 1)
    box(brush, BOARDS.dark, Math.min(board + wide - 1, x + width - 2), y, 1, height - 1)
    board += wide
  }
  box(brush, 'rgba(32, 18, 58, 0.24)', x + 1, y, width - 2, 3)
}

/** Where Fitz's window is, from his shed's top left. */
const FITZ_WINDOW = { x: 41, y: 33, look: { width: 17, height: 14, state: 'shut', trim: '#D6B27C', curtains: '#E8604E' } } as const

/** 66 by 66 with its moss roof. The door is ajar, and there is a cushion in it. */
export function fitzShed(brush: Brush, x: number, y: number) {
  shade(brush, x - 2, y + 60, 72, 7, 0.3)
  boarded(brush, x + 4, y + 26, 58, 39)
  roof(brush, x, y, 66, { kind: 'tiles', colour: 'moss', deep: 28 })
  outlined(brush, '#5B3426', x + 13, y + 34, 19, 31)
  outlined(brush, '#7A4A33', x + 13, y + 34, 15, 31)
  box(brush, '#9C6242', x + 14, y + 35, 1, 29)
  box(brush, '#5B3426', x + 15, y + 43, 11, 1)
  box(brush, '#5B3426', x + 15, y + 55, 11, 1)
  box(brush, '#F2D279', x + 24, y + 50, 2, 2)
  outlined(brush, '#8FA3E8', x + 27, y + 58, 8, 7)
  windowOn(brush, x + FITZ_WINDOW.x, y + FITZ_WINDOW.y, FITZ_WINDOW.look)
  // A spade and a fork, hung up where he can find them.
  tool(brush, x + 7, y + 33, 'spade')
  tool(brush, x + 38, y + 50, 'pot')
  tool(brush, x + 48, y + 50, 'pot')
}

export function fitzShedLit(brush: Brush, x: number, y: number) {
  const { look } = FITZ_WINDOW
  for (const pane of [2, 10])
    box(brush, '#FFD98A', x + FITZ_WINDOW.x + pane, y + FITZ_WINDOW.y + 2, 5, look.height - 4)
}

function tool(brush: Brush, x: number, y: number, what: 'spade' | 'fork' | 'pot') {
  if (what === 'pot') {
    outlined(brush, '#C4603C', x, y + 8, 8, 7)
    box(brush, '#E08055', x + 1, y + 9, 6, 1)
    box(brush, '#48B06E', x + 2, y + 5, 4, 3)
    box(brush, '#7FD48E', x + 3, y + 4, 1, 2)
    return
  }
  box(brush, PLUM, x, y, 5, 3)
  box(brush, PLUM, x + 1, y + 2, 3, 17)
  box(brush, '#D6B27C', x + 2, y + 1, 1, 16)
  outlined(brush, '#A9B4C2', x - 1, y + 16, 7, 9)
  if (what === 'fork') {
    for (const gap of [1, 3])
      box(brush, PLUM, x + gap, y + 19, 1, 5)
  }
}

/** The lean-to against the side of it, 58 by 64: a tin roof on two posts, and somewhere dry for a workbench. */
export function leanTo(brush: Brush, x: number, y: number) {
  shade(brush, x, y + 58, 60, 6, 0.3)
  boarded(brush, x + 3, y + 12, 55, 48)
  box(brush, 'rgba(32, 18, 58, 0.42)', x + 4, y + 12, 54, 47)
  // Hung along the back, out of the rain.
  tool(brush, x + 48, y + 21, 'fork')
  tool(brush, x + 8, y + 19, 'spade')
  for (const [across, colour] of [[18, '#C9CED8'], [25, '#F2D279'], [32, CORAL]] as const) {
    box(brush, PLUM, x + across, y + 17, 1, 3)
    outlined(brush, colour, x + across - 2, y + 19, 5, 6)
  }
  roof(brush, x, y, 62, { kind: 'tin', deep: 15, lean: 3 })
  for (const post of [x + 1, x + 55]) {
    outlined(brush, '#8A6B4A', post, y + 14, 5, 48)
    box(brush, '#A98A66', post + 1, y + 15, 1, 46)
  }
}

/** Joyce's, 50 by 58: painted, swept, and with a proper curtain. */
export function joyceShed(brush: Brush, x: number, y: number) {
  shade(brush, x - 2, y + 53, 55, 6, 0.3)
  wall(brush, x + 4, y + 22, 42, 36, 'mint', 'boards')
  roof(brush, x, y, 50, { kind: 'tiles', colour: 'red', deep: 25, lean: 6 })
  outlined(brush, '#2B8C7E', x + 8, y + 30, 15, 28)
  box(brush, '#48BDAA', x + 9, y + 31, 1, 26)
  box(brush, '#1E6B62', x + 11, y + 35, 9, 8)
  box(brush, '#1E6B62', x + 11, y + 46, 9, 8)
  box(brush, '#F2D279', x + 19, y + 44, 2, 2)
  windowOn(brush, x + 27, y + 31, { width: 15, height: 14, trim: '#FFFFFF', curtains: '#F2B53A' })
  // Two of the cups, washed, on hooks under the sill.
  for (const [across, colour] of [[27, '#E8604E'], [35, '#8FA3E8']] as const) {
    outlined(brush, colour, x + across, y + 49, 6, 6)
    box(brush, '#FFFFFF', x + across + 1, y + 50, 1, 3)
    box(brush, PLUM, x + across + 6, y + 50, 2, 1)
    box(brush, PLUM, x + across + 7, y + 51, 1, 2)
    box(brush, PLUM, x + across + 6, y + 53, 2, 1)
  }
}

export function joyceShedLit(brush: Brush, x: number, y: number) {
  for (const pane of [2, 9])
    box(brush, '#FFD98A', x + 27 + pane, y + 33, 4, 10)
}

/** Joyce's lantern, on a crook in the grass: 14 by 34, painted straight on. */
export function crookLantern(brush: Brush, x: number, y: number) {
  shade(brush, x, y + 31, 9, 3)
  line(brush, PLUM, x + 2, y + 3, x + 2, y + 32, 3)
  box(brush, '#4F6FA8', x + 3, y + 4, 1, 28)
  box(brush, PLUM, x + 3, y, 8, 3)
  box(brush, '#4F6FA8', x + 4, y + 1, 6, 1)
  box(brush, PLUM, x + 10, y + 2, 1, 4)
  outlined(brush, '#33456E', x + 6, y + 5, 9, 3)
  outlined(brush, '#DCE8EE', x + 7, y + 7, 7, 8)
  outlined(brush, '#33456E', x + 6, y + 13, 9, 3)
}

export function crookLanternLit(brush: Brush, x: number, y: number) {
  box(brush, '#FFE9A8', x + 8, y + 8, 5, 5)
  box(brush, '#FFFFFF', x + 9, y + 8, 2, 3)
}
