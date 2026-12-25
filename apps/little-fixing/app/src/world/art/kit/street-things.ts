import type { Glow } from '../light'
import type { Brush } from '../paint'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'
import { wordsWide, write } from './letters'
import { hangs, line, oval, roundThing } from './shapes'
import { enamelSign } from './signs'

/** What stands about in the street. Every one is a sprite with its feet on the bottom row. */

/** The garden’s street lamp, 14 by 46. */
export function paintStreetLamp() {
  return picture(14, 46, (brush) => {
    shade(brush, 0, 42, 14, 4)
    outlined(brush, '#33456E', 1, 0, 12, 5)
    outlined(brush, '#DCE8EE', 2, 3, 10, 12)
    box(brush, '#FFFFFF', 4, 5, 3, 4)
    box(brush, '#33456E', 3, 13, 8, 2)
    box(brush, PLUM, 5, 15, 5, 27)
    box(brush, '#33456E', 6, 15, 3, 27)
    box(brush, '#4F6FA8', 6, 15, 1, 27)
    outlined(brush, '#33456E', 2, 40, 10, 5)
  })
}

/** Its glass alight, for `paintLit`: the lamp’s own x and feet. */
export function streetLampLit(brush: Brush, x: number, feet: number) {
  box(brush, '#FFE9A8', x + 3, feet - 42, 8, 9)
  box(brush, '#FFFFFF', x + 4, feet - 41, 3, 4)
}

/** The pool of light under it, for `glows`: the lamp’s own x and feet, in the picture’s pixels. */
export const streetLampGlow = (x: number, feet: number): Glow => ({ x: x + 7, y: feet - 10, reach: { x: 60, y: 40 } })

const WOOD = { face: '#A2683A', light: '#D69A5E', dark: '#8A5530' }

/** A bench from in front, 34 by 19. `hasCaps` is the ends of its rails, which can go missing. */
export function paintBench(hasCaps = true) {
  return picture(34, 19, (brush) => {
    shade(brush, 0, 16, 34, 3)
    for (const leg of [2, 27])
      outlined(brush, '#33456E', leg, 12, 5, 7)
    outlined(brush, WOOD.face, 0, 0, 34, 6)
    box(brush, WOOD.light, 1, 1, 32, 1)
    outlined(brush, WOOD.dark, 0, 5, 34, 4)
    outlined(brush, WOOD.light, 0, 8, 34, 7)
    box(brush, WOOD.face, 1, 13, 32, 1)
    if (!hasCaps)
      return
    for (const end of [0, 31])
      outlined(brush, '#33456E', end, 7, 3, 9)
  })
}

/** The same bench from behind, for one that looks at the sea: somebody on it is painted first. */
export function paintBenchBack() {
  return picture(34, 19, (brush) => {
    shade(brush, 0, 16, 34, 3)
    for (const leg of [2, 27])
      outlined(brush, '#33456E', leg, 9, 5, 10)
    for (const slat of [0, 5]) {
      outlined(brush, WOOD.dark, 0, slat, 34, 6)
      box(brush, WOOD.face, 1, slat + 1, 32, 1)
    }
    for (const iron of [3, 28])
      box(brush, '#33456E', iron, 1, 3, 9)
  })
}

/** A bin, 13 by 18, green iron and full to the top. */
export function paintBin(isFull = true) {
  return picture(13, 18, (brush) => {
    shade(brush, 0, 15, 13, 3)
    if (isFull) {
      outlined(brush, CREAM, 3, 0, 5, 6)
      outlined(brush, CORAL, 6, 1, 5, 5)
    }
    outlined(brush, '#2F7A62', 1, 4, 11, 14)
    box(brush, '#48A586', 2, 5, 3, 11)
    box(brush, '#1F5746', 9, 5, 2, 12)
    for (const slat of [5, 8])
      box(brush, '#1F5746', slat, 8, 1, 8)
    outlined(brush, '#48A586', 0, 3, 13, 5)
    box(brush, PLUM, 3, 5, 7, 1)
  })
}

/** A post box, 14 by 30, red with a black foot. */
export function paintPostBox() {
  return picture(14, 30, (brush) => {
    shade(brush, 0, 27, 14, 3)
    outlined(brush, PLUM, 1, 25, 12, 5)
    outlined(brush, '#D8463C', 1, 4, 12, 23)
    box(brush, '#F0826E', 2, 6, 2, 20)
    box(brush, '#A32E30', 10, 6, 2, 20)
    outlined(brush, '#D8463C', 2, 0, 10, 4)
    outlined(brush, '#D8463C', 0, 2, 14, 5)
    box(brush, '#F0826E', 1, 3, 12, 1)
    box(brush, PLUM, 4, 9, 7, 2)
    box(brush, CREAM, 5, 13, 5, 6)
    box(brush, '#8E8598', 6, 14, 3, 1)
    box(brush, '#8E8598', 6, 16, 3, 1)
  })
}

/** A noticeboard on two posts, 36 by 34, with whatever is pinned to it: marks where words are, and one picture. */
export function paintNoticeboard() {
  return picture(36, 34, (brush) => {
    shade(brush, 1, 31, 34, 3)
    for (const leg of [3, 28])
      outlined(brush, '#7A4A33', leg, 4, 5, 30)
    outlined(brush, '#A2683A', 0, 3, 36, 23)
    box(brush, WOOD.light, 1, 4, 34, 1)
    box(brush, '#D5A877', 3, 6, 30, 17)
    outlined(brush, '#7A4A33', 0, 0, 36, 5)
    box(brush, '#9C6242', 1, 1, 34, 1)
    for (const [x, y, width, height, paper, ink] of [[4, 7, 8, 10, CREAM, '#8E8598'], [13, 8, 10, 7, '#FFE08A', '#8A5A1C'], [24, 7, 8, 11, '#D3EEF6', '#4F6FA8'], [14, 16, 7, 6, '#F7C2B8', '#B23F3A']] as const) {
      box(brush, 'rgba(32, 18, 58, 0.24)', x + 1, y + 1, width, height)
      box(brush, paper, x, y, width, height)
      for (let row = y + 3; row < y + height - 1; row += 2)
        box(brush, ink, x + 1, row, width - (row % 4 === 0 ? 4 : 2), 1)
      box(brush, CORAL, x + Math.floor(width / 2), y, 1, 1)
    }
  })
}

export interface SignpostBoard {
  words: string
  way: 'left' | 'right'
  /** The board’s own paint. Cream, unless said. */
  colour?: string
}

/** How wide a signpost’s picture is. The post is in the middle of it. */
export const signpostWide = (boards: readonly SignpostBoard[]) => 2 * Math.max(...boards.map(({ words }) => wordsWide(words) + 8)) + 2

/** A wooden post with a board for each place, pointing: 12 tall for each board and 14 more. Real words, so keep them short. */
export function paintSignpost(boards: readonly SignpostBoard[]) {
  const width = signpostWide(boards)
  const height = boards.length * 12 + 14
  const post = Math.floor(width / 2) - 2
  return picture(width, height, (brush) => {
    shade(brush, post - 4, height - 3, 14, 3)
    outlined(brush, '#7A4A33', post, 0, 5, height)
    box(brush, '#9C6242', post + 1, 1, 1, height - 2)
    boards.forEach(({ words, way, colour = '#FFF3DC' }, index) => {
      const long = wordsWide(words) + 10
      const y = 3 + index * 12
      const x = way === 'right' ? post - 2 : post + 7 - long
      const tip = way === 'right' ? x + long : x - 3
      outlined(brush, colour, x, y, long, 11)
      // The point, a column at a time.
      for (let step = 0; step < 4; step++) {
        const across = way === 'right' ? tip - 1 + step : tip + 3 - step
        box(brush, PLUM, across, y + 1 + step, 1, 9 - step * 2)
        if (step < 3)
          box(brush, colour, across, y + 2 + step, 1, 7 - step * 2)
      }
      box(brush, 'rgba(32, 18, 58, 0.14)', x + 1, y + 9, long - 2, 1)
      write(brush, words, x + (way === 'right' ? 4 : 5), y + 3, colour === '#FFF3DC' ? '#5B3426' : '#FFFFFF')
    })
  })
}

/** The tram stop: an enamel sign on a pole, 44 by 42, wider for a longer name. The pole is in the middle. */
export function paintTramStop(words = 'Tram') {
  const width = Math.max(42, wordsWide(words) + 14)
  return picture(width, 42, (brush) => {
    const pole = Math.floor(width / 2) - 1
    shade(brush, pole - 4, 39, 12, 3)
    box(brush, PLUM, pole, 14, 4, 27)
    box(brush, '#33456E', pole + 1, 14, 2, 26)
    box(brush, '#4F6FA8', pole + 1, 14, 1, 26)
    outlined(brush, '#33456E', pole - 3, 38, 10, 4)
    enamelSign(brush, 0, 0, words, width)
  })
}

/** A washing line between two poles, 66 by 34, two frames: everything on it swings. */
export function paintWashingLine(frame = 0) {
  return picture(66, 34, (brush) => {
    for (const pole of [0, 62]) {
      shade(brush, pole, 31, 4, 3)
      outlined(brush, '#8A6B4A', pole, 2, 4, 32)
      box(brush, '#A98A66', pole + 1, 3, 1, 29)
    }
    for (let x = 3; x < 63; x++)
      box(brush, PLUM, x, 4 + hangs((x - 3) / 60, 3), 1, 1)
    const cloth = (x: number, width: number, height: number, face: string, dark: string, swing = frame) => {
      const y = 5 + hangs((x + width / 2 - 3) / 60, 3)
      outlined(brush, face, x, y, width, height - 2)
      outlined(brush, face, x + swing, y + height - 7, width, 7)
      box(brush, face, x + 1, y + 1, width - 2, height - 5)
      box(brush, dark, x + 1 + swing, y + height - 3, width - 2, 2)
      box(brush, YELLOW, x + 1, y - 1, 1, 2)
      box(brush, YELLOW, x + width - 2, y - 1, 1, 2)
    }
    cloth(6, 15, 17, '#FFF8EA', '#D8C9E0')
    // A jumper, with its arms down.
    cloth(24, 4, 10, '#D99A1E', '#C98622')
    cloth(35, 4, 10, '#D99A1E', '#C98622')
    cloth(26, 11, 13, YELLOW, '#C98622')
    cloth(41, 5, 9, CORAL, '#B23F3A')
    cloth(46, 5, 9, CORAL, '#B23F3A', 1 - frame)
    cloth(53, 8, 12, '#8FA3E8', '#4B6BC1')
  })
}

/** A water butt, 16 by 24: blue, with a tap or the hole where the tap was. The garden’s has a frog; this one has not. */
export function paintWaterButt(hasTap = true) {
  return picture(16, 24, (brush) => {
    shade(brush, 0, 20, 16, 4)
    outlined(brush, '#4F6FA8', 1, 3, 14, 20)
    box(brush, '#6F8FCB', 3, 4, 2, 18)
    box(brush, '#33456E', 12, 4, 2, 18)
    for (const hoop of [8, 16])
      box(brush, '#33456E', 2, hoop, 12, 1)
    outlined(brush, '#33456E', 0, 0, 16, 6)
    box(brush, '#8CC6E2', 2, 2, 12, 2)
    box(brush, '#D8F3F8', 3, 2, 4, 1)
    if (!hasTap)
      box(brush, PLUM, 7, 18, 2, 2)
    if (hasTap) {
      outlined(brush, YELLOW, 5, 16, 6, 4)
      box(brush, YELLOW, 6, 19, 2, 2)
      box(brush, PLUM, 7, 15, 2, 2)
    }
  })
}

/** A wheelbarrow, 30 by 19, its wheel to the left. `load` is what is in it. */
export function paintWheelbarrow(load: 'none' | 'soil' | 'pumpkins' = 'none') {
  return picture(30, 19, (brush) => {
    shade(brush, 1, 16, 27, 3)
    line(brush, PLUM, 12, 11, 28, 6, 3)
    line(brush, '#C99A5B', 13, 12, 28, 7)
    box(brush, PLUM, 19, 12, 3, 7)
    if (load === 'soil') {
      oval(brush, PLUM, 6, 0, 17, 10)
      oval(brush, '#7A4F30', 7, 1, 15, 9)
      box(brush, '#94633E', 10, 2, 5, 1)
    }
    if (load === 'pumpkins') {
      roundThing(brush, '#E8843A', 7, 0, 9, 8)
      roundThing(brush, '#E8843A', 14, 1, 9, 8)
    }
    for (let row = 0; row < 8; row++) {
      const inset = Math.floor(row / 2)
      box(brush, PLUM, 4 + inset, 5 + row, 21 - inset * 2, 1)
      if (row > 0 && row < 7)
        box(brush, row < 2 ? '#63B4BC' : row > 5 ? '#2F7E8E' : '#4BA0AE', 5 + inset, 5 + row, 19 - inset * 2, 1)
    }
    roundThing(brush, '#5A5280', 0, 9, 10, 10)
    roundThing(brush, '#D9CFC0', 3, 12, 4, 4)
  })
}

/** A bicycle from the side, 32 by 23, with a basket. */
export function paintBicycle(colour = CORAL) {
  return picture(32, 23, (brush) => {
    shade(brush, 1, 20, 30, 3)
    for (const wheel of [0, 19]) {
      oval(brush, PLUM, wheel, 10, 13, 13)
      brush.clearRect(wheel + 3, 12, 7, 9)
      brush.clearRect(wheel + 2, 13, 9, 7)
      box(brush, '#C9CED8', wheel + 6, 12, 1, 9)
      box(brush, '#C9CED8', wheel + 2, 16, 9, 1)
      box(brush, PLUM, wheel + 5, 15, 3, 3)
    }
    // The frame, then the shine on it.
    for (const [fromX, fromY, toX, toY] of [[6, 16, 11, 8], [11, 8, 21, 8], [11, 8, 15, 16], [6, 16, 15, 16], [15, 16, 21, 8], [21, 6, 25, 16]] as const)
      line(brush, colour, fromX, fromY, toX, toY, 2)
    box(brush, 'rgba(255, 255, 255, 0.4)', 12, 8, 9, 1)
    box(brush, PLUM, 10, 5, 2, 4)
    outlined(brush, '#5B3426', 7, 3, 8, 3)
    line(brush, PLUM, 21, 3, 21, 7, 2)
    box(brush, PLUM, 18, 2, 5, 2)
    outlined(brush, '#C99A5B', 23, 4, 9, 7)
    for (const weave of [25, 27, 29])
      box(brush, '#8A633A', weave, 5, 1, 5)
    roundThing(brush, '#C9CED8', 13, 14, 5, 5)
  })
}

/** A workbench, 40 by 22, for a shed or a yard: a vice at the left, a socket at the right, a box of bits below. Scenery: the one a printer goes on is `benchSprite`. */
export function paintWorkbench() {
  return picture(40, 22, (brush) => {
    shade(brush, 1, 19, 38, 3)
    outlined(brush, '#B9834D', 9, 14, 15, 7)
    box(brush, '#E2B07A', 10, 15, 13, 2)
    for (const leg of [3, 33])
      outlined(brush, '#8A6238', leg, 9, 4, 13)
    box(brush, PLUM, 6, 18, 28, 2)
    outlined(brush, '#C99A5B', 0, 3, 40, 9)
    box(brush, '#E3B878', 1, 4, 38, 2)
    box(brush, '#8A6238', 1, 10, 38, 1)
    box(brush, '#B0834A', 14, 7, 8, 1)
    // The vice, and the socket.
    outlined(brush, '#4F6FA8', 2, 0, 9, 7)
    box(brush, '#8FAEDC', 3, 1, 7, 1)
    box(brush, PLUM, 6, 1, 1, 5)
    box(brush, '#C9CED8', 4, 7, 5, 1)
    outlined(brush, CREAM, 28, 6, 7, 5)
    box(brush, PLUM, 30, 8, 1, 1)
    box(brush, PLUM, 32, 8, 1, 1)
  })
}
