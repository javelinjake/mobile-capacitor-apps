import type { Brush } from '../paint'
import { box, picture, PLUM, scatter, shade } from '../paint'
import { WINDOW } from './shape'

/** The tall windows along the back of the works, and what comes in at them. */

const { wide: WIDE, tall: TALL } = WINDOW
const PANE = 8

/** How far in the edge is at each row from the top, so that the window is round at the top. */
const roundTop = (row: number, half: number) => row >= half ? 0 : Math.round(half - Math.sqrt(half ** 2 - (half - row) ** 2))

function arch(brush: Brush, colour: string, x: number, y: number, wide: number, tall: number) {
  for (let row = 0; row < tall; row++) {
    const inset = roundTop(row * 1.7, wide / 2)
    box(brush, colour, x + inset, y + row, wide - inset * 2, 1)
  }
}

/** Every pane of the window at 0, 0, each with a number of its own, cut off round the top. */
function panes(brush: Brush, salt: number, colour: (roll: number, row: number) => string) {
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 4; column++) {
      for (let line = 0; line < PANE - 1; line++) {
        const y = 2 + row * PANE + line
        const inset = roundTop((y - 1) * 1.7, WIDE / 2 - 1) + 1
        const from = Math.max(inset, 2 + column * PANE)
        const to = Math.min(WIDE - inset, 2 + column * PANE + PANE - 1)
        if (to > from)
          box(brush, colour(scatter(column, row, salt), row), from, y, to - from, 1)
      }
    }
  }
}

/** The window itself. A few panes have been mended with a bit of board. */
export function tallWindow(brush: Brush, x: number, y: number) {
  brush.translate(x, y)
  arch(brush, PLUM, 0, 0, WIDE, TALL)
  arch(brush, '#7D8FB8', 1, 1, WIDE - 2, TALL - 2)
  panes(brush, x, roll => roll > 0.94 ? '#8A6A52' : roll > 0.75 ? '#C3D3EC' : '#B2C6E6')
  // The sill, and the dust on it.
  box(brush, PLUM, -2, TALL - 4, WIDE + 4, 4)
  box(brush, '#A7AFC0', -1, TALL - 3, WIDE + 2, 2)
  box(brush, '#C3CAD6', -1, TALL - 3, WIDE + 2, 1)
  shade(brush, 0, TALL, WIDE, 2, 0.2)
  brush.translate(-x, -y)
}

const SKIES = {
  day: ['#CFE3F7', '#BBD4F0', '#E6F1FB', '#A9C2E4'],
  dusk: ['#F3B7A6', '#D99BB4', '#FBD3B0', '#A982B4'],
  night: ['#7E8CD6', '#6C79C6', '#A3AEEA', '#5863AE'],
} as const
export type Sky = keyof typeof SKIES

/** Only the glass, with the sky behind it: it shines through the dark of the works. */
export function paintGlass(sky: Sky, salt: number) {
  const [main, low, bright, dull] = SKIES[sky]
  return picture(WIDE, TALL, brush => panes(brush, salt, (roll, row) => roll > 0.94 ? 'rgba(0, 0, 0, 0)' : roll > 0.75 ? bright : roll < 0.16 ? dull : row > 2 ? low : main))
}

/** The light from one window, leaning across the bay to the floor. It is laid over everything, very thin. 118 by 190. */
export function paintShaft(sky: Sky) {
  const [, , bright] = SKIES[sky]
  return picture(118, 190, (brush) => {
    brush.fillStyle = bright
    for (let row = 0; row < 190; row++) {
      const lean = Math.round(row * 0.36)
      const wide = WIDE - 4 + Math.round(row * 0.1)
      brush.globalAlpha = 0.17 * (1 - row / 190) ** 0.8
      brush.fillRect(lean, row, wide, 1)
      // A brighter streak down the middle of it.
      if (row > 6)
        brush.fillRect(lean + 9, row, 8, 1)
    }
  })
}

/** Where the light of a window lands: its panes on the floor, leaning. 64 by 34. */
export function paintPatch(sky: Sky) {
  // The sky is blue, but the sun on a floor is not.
  const bright = sky === 'day' ? '#FFF3CF' : SKIES[sky][2]
  return picture(64, 34, (brush) => {
    for (let row = 0; row < 34; row++) {
      if (row % 9 === 8)
        continue
      const lean = Math.round(row * 0.6)
      for (let pane = 0; pane < 4; pane++)
        box(brush, bright, lean + pane * 11, row, 9, 1)
    }
  })
}

/** The skylight up in the roof. Broken, the frame hangs open and there is a pigeon in it. 44 by 26. */
export function paintSkylight(isShut: boolean) {
  return picture(48, 44, (brush) => {
    box(brush, PLUM, 1, 0, 46, 27)
    box(brush, '#C3CAD6', 2, 1, 44, 25)
    box(brush, '#8A93A8', 2, 24, 44, 2)
    if (isShut) {
      for (const x of [4, 18, 32]) {
        box(brush, '#B8D8F2', x, 3, 12, 19)
        box(brush, '#DCEEFA', x + 2, 4, 3, 8)
      }
      // The new catch.
      box(brush, PLUM, 21, 20, 7, 5)
      box(brush, '#E8604E', 22, 21, 5, 3)
      return
    }
    // Only sky, and the frame swung down on its hinge.
    box(brush, '#3E4A7E', 4, 3, 40, 19)
    box(brush, '#A9C6EA', 4, 3, 40, 14)
    box(brush, '#C9DDF3', 9, 6, 13, 2)
    for (let row = 0; row < 17; row++) {
      box(brush, PLUM, 4 + Math.floor(row / 3), 21 + row, 40, 1)
      box(brush, row % 8 < 1 || row > 14 ? '#C3CAD6' : '#8FB0D6', 5 + Math.floor(row / 3), 21 + row, 38, 1)
    }
    for (const x of [17, 31])
      box(brush, '#C3CAD6', x, 22, 2, 14)
    box(brush, PLUM, 10, 38, 38, 1)
  })
}

/** He has been here longer than you have. Looking down, or having a look round. 14 by 13. */
export function paintLandlord(look: 'down' | 'round') {
  return picture(15, 13, (brush) => {
    const turn = look === 'down' ? 0 : 2
    box(brush, PLUM, 2, 5, 11, 7)
    box(brush, PLUM, 0, 7, 4, 3)
    box(brush, PLUM, 7 + turn, 0, 6, 7)
    box(brush, '#8D91B0', 3, 6, 9, 5)
    box(brush, '#ABB2CA', 3, 6, 6, 2)
    box(brush, '#6B748A', 1, 8, 4, 1)
    box(brush, '#5F7F8E', 8 + turn, 1, 4, 5)
    box(brush, '#6FA88E', 8 + turn, 4, 4, 2)
    box(brush, '#F2B53A', 9 + turn, 2, 1, 1)
    box(brush, '#F2B53A', look === 'down' ? 6 : 13 + 1, 3, 1, 1)
    box(brush, '#E8604E', 5, 12, 1, 1)
    box(brush, '#E8604E', 9, 12, 1, 1)
  })
}
