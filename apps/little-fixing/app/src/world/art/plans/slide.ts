import type { Brush } from '../paint'
import { PLASTICS } from '../kit/colours'
import { line } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, shade, stamp } from '../paint'
import { pegsRound, pile } from './pegs'

/** The slide by the flats, 40 by 44: up on the left, and down on the right. */
const [LIGHT, MAIN] = PLASTICS.TPU
const POST = '#2B8C7E'
export const SLIDE = { wide: 42, tall: 44, top: { x: 10, y: 14 }, end: { x: 31, y: 36 } }

function steps(brush: Brush) {
  for (const x of [0, 9])
    outlined(brush, POST, x, 8, 4, 34)
  for (let rung = 17; rung < 40; rung += 6)
    outlined(brush, '#48BDAA', 2, rung, 9, 3)
}

export function paintSlide(look: 'pegs' | 'half' | 'done') {
  return picture(SLIDE.wide, SLIDE.tall, (brush) => {
    if (look === 'pegs') {
      pegsRound(brush, 0, 19, 40, 13)
      return
    }
    shade(brush, 1, 39, 39, 5)
    steps(brush)
    if (look === 'half') {
      pile(brush, 20, 32, PLASTICS.TPU)
      outlined(brush, '#FFF3DC', 17, 20, 18, 9)
      box(brush, CORAL, 20, 23, 12, 1)
      box(brush, CORAL, 20, 25, 7, 1)
      outlined(brush, '#A2683A', 24, 28, 3, 6)
      return
    }
    outlined(brush, POST, 31, 31, 4, 10)
    // The bed of it, with a lip on each side, flattening out at the bottom.
    for (const [colour, down, thick] of [[PLUM, 0, 9], [MAIN, 1, 7], [LIGHT, 2, 3]] as const) {
      line(brush, colour, 11, 14 + down, 31, 32 + down, thick)
      box(brush, colour, 31, 32 + down, 9, thick)
    }
    outlined(brush, MAIN, 0, 5, 13, 4)
    outlined(brush, MAIN, 4, 14, 10, 4)
  })
}

const HAIR = ['#5B3426', '#E8A33C', '#2A1F3D']
const JUMPERS = [CORAL, '#4F8FCB', '#48B06E']

/** Somebody small, 11 by 13: sitting to come down, or stood waiting at the bottom. */
export function paintSmallOne(which: number, isSitting: boolean) {
  const rows = isSitting
    ? ['..KKKKK..', '.KHHHHHK.', '.KHSSSSK.', '.KHSKSKK.', '..KSSSK..', '.KJJJJKK.', '.KJJJJJJK', '..KBBBBBK', '...KKKKK.']
    : ['..KKKKK..', '.KHHHHHK.', '.KHSSSSK.', '.KHSKSKK.', '..KSSSK..', '.KJJJJJK.', '.KJJJJJK.', '..KBBBK..', '..KBKBK..', '..KKKKK..']
  return picture(11, 12, brush => stamp(brush, rows, { K: PLUM, H: HAIR[which % 3]!, S: '#E9B08A', J: JUMPERS[which % 3]!, B: '#33456E' }, 1, 12 - rows.length))
}
