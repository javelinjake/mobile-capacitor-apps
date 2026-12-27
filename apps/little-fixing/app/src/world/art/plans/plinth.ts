import type { Brush } from '../paint'
import { PLASTICS, tones } from '../kit/colours'
import { line, roundThing } from '../kit/shapes'
import { box, outlined, picture, PLUM, shade, stamp } from '../paint'
import { pegsRound } from './pegs'

/** The plinth on the old quay, 32 by 62 with what stands on it. It has had nothing on it for as long as anybody remembers. */
export const PLINTH = { wide: 36, tall: 64 }
const TOP = 38
const [LIGHT, MAIN] = PLASTICS.Nylon
const SHADE = '#A9966F'

function plinth(brush: Brush, isPolished: boolean) {
  const stone = tones(isPolished ? 'cream' : 'steel')
  shade(brush, 0, 59, 36, 5)
  outlined(brush, stone.shade, 0, 55, 34, 7)
  outlined(brush, stone.main, 3, TOP + 3, 28, 18)
  box(brush, stone.light, 4, TOP + 4, 26, 1)
  outlined(brush, stone.shade, 1, TOP, 32, 5)
  box(brush, stone.light, 2, TOP + 1, 30, 1)
  outlined(brush, isPolished ? '#E9B13F' : '#8A7440', 9, TOP + 8, 16, 8)
  box(brush, isPolished ? '#7A4A2B' : '#5B4A2E', 11, TOP + 10, 12, 1)
  box(brush, isPolished ? '#7A4A2B' : '#5B4A2E', 11, TOP + 12, isPolished ? 8 : 5, 1)
}

/** Six feet of gate handle. */
function handle(brush: Brush) {
  outlined(brush, MAIN, 10, 2, 14, 36)
  box(brush, LIGHT, 11, 3, 3, 34)
  for (const screw of [5, 31])
    roundThing(brush, SHADE, 15, screw, 5, 5)
  line(brush, PLUM, 19, 13, 31, 13, 7)
  line(brush, MAIN, 19, 14, 30, 14, 5)
  line(brush, LIGHT, 19, 14, 30, 14, 2)
  roundThing(brush, SHADE, 14, 12, 9, 9)
}

/** The tram, a good deal smaller and all in one colour. */
function tram(brush: Brush) {
  outlined(brush, SHADE, 13, 14, 9, 3)
  outlined(brush, MAIN, 2, 17, 30, 4)
  outlined(brush, LIGHT, 0, 20, 34, 15)
  box(brush, MAIN, 1, 29, 32, 5)
  box(brush, PLUM, 1, 28, 32, 1)
  outlined(brush, SHADE, 2, 22, 5, 11)
  for (const pane of [9, 15, 21, 27])
    outlined(brush, SHADE, pane, 22, 5, 5)
  for (const wheel of [5, 11, 20, 26])
    roundThing(brush, SHADE, wheel, 33, 5, 5)
}

const CAT = [
  '..KK.......KK...',
  '.KLLK.....KLLK..',
  '.KLLLKKKKKLLMK..',
  '.KLLLLLLLLLMMK..',
  '.KLLKLLLLKLMMK..',
  '.KLLLLKKLLLMMK..',
  '.KLLLLLLLLLMMK..',
  '..KLLLLLLLMMK...',
  '...KKMMMMMKK....',
  '..KLLLLLLLMK....',
  '.KLLLLLLLLMMK...',
  '.KLLLLLLLLLMK...',
  'KLLLLLLLLLLMMK..',
  'KLLLLLLLLLLMMKKK',
  'KLLLLLLLLLLMMKMK',
  'KLLLKLLLKLLMMKMK',
  'KLLLKLLLKLLMMMMK',
  'KLLLKLLLKLLMMMK.',
  '.KKKKKKKKKKKKK..',
]

/** Under a sheet, tied round with string. */
function sheet(brush: Brush) {
  for (let row = 0; row < 32; row++) {
    const half = Math.round(7 + 8 * Math.sqrt(row / 31))
    box(brush, PLUM, 17 - half - 1, 6 + row, half * 2 + 2, 1)
    box(brush, '#FFF8EA', 17 - half, 6 + row, half * 2, 1)
    box(brush, '#D8C9AC', 17 + half - 4, 6 + row, 4, 1)
  }
  box(brush, PLUM, 10, 5, 14, 1)
  line(brush, '#E8604E', 6, 24, 28, 26)
  for (const fold of [10, 18])
    line(brush, '#D8C9AC', fold, 14, fold - 2, 36)
}

/** `empty`, `pegs`, `half`, or whatever you said it should be. */
export function paintPlinth(look: string) {
  const isDone = !['empty', 'pegs', 'half'].includes(look)
  return picture(PLINTH.wide, PLINTH.tall, (brush) => {
    plinth(brush, isDone)
    if (look === 'pegs')
      pegsRound(brush, 0, 46, 34, 7, 'near')
    else if (look === 'half')
      sheet(brush)
    else if (look === 'gate-handle')
      handle(brush)
    else if (look === 'tram')
      tram(brush)
    else if (look === 'cat')
      brush.drawImage(picture(32, 38, big => stampTwice(big)), 1, 0)
  })
}

/** Twice the size, and in four colours, so it is plainly a statue. */
function stampTwice(brush: Brush) {
  brush.scale(2, 2)
  stamp(brush, CAT, { K: PLUM, L: LIGHT, M: MAIN })
}
