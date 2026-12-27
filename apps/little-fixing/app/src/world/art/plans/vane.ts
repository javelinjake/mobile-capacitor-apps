import { PLASTICS } from '../kit/colours'
import { line } from '../kit/shapes'
import { box, mirrored, outlined, picture, PLUM, shade, stamp, YELLOW } from '../paint'
import { stringTo } from './pegs'

/** What goes on the post office roof: a gull with a letter in its beak, which turns to face the weather. */
const [, BLUE] = PLASTICS.ASA

/** The ladder against the end wall, 14 by 40, for as long as anybody is up and down it. */
export function paintVaneLadder() {
  return picture(16, 42, (brush) => {
    shade(brush, 1, 38, 14, 4)
    for (const side of [1, 10])
      outlined(brush, '#D69A5E', side, 0, 4, 41)
    for (let rung = 4; rung < 38; rung += 6)
      outlined(brush, '#A2683A', 3, rung, 9, 3)
  })
}

const GULL = [
  '...........KKK....',
  '..........KWWWK...',
  '.........KWWKWYYLL',
  'KK......KWWWWWK.LL',
  'KWKKKKKKWWWWWK....',
  '.KGGGGGWWWWWK.....',
  '..KKGGGGWWWK......',
  '....KKKKKKK.......',
]

const COLOURS = { K: PLUM, W: '#FFFFFF', G: '#A9B4C2', Y: YELLOW, L: '#F78E7C' }
const gull = () => picture(18, 10, brush => stamp(brush, GULL, COLOURS, 0, 1))
/** End on, as it comes round. */
const head = () => picture(10, 10, brush => stamp(brush, ['..KKKK....', '.KWWWWK...', '.KKWWKK...', '.KWYYWK...', 'KWWLLWWK..', 'KGWLLWGK..', 'KGWWWWGK..', '.KKKKKK...'], COLOURS, 0, 1))

export type VaneWay = 'right' | 'left' | 'towards'

/** 26 by 34, its foot on the ridge. `way` is which way the gull is facing. */
export function paintVane(look: 'pegs' | 'half' | VaneWay) {
  return picture(26, 34, (brush) => {
    if (look === 'pegs') {
      stringTo(brush, 22, 33, 10, 24)
      return
    }
    outlined(brush, BLUE, 11, 14, 4, 20)
    box(brush, '#FFFFFF', 12, 15, 1, 17)
    // The four ways, and the only letter there is room for.
    line(brush, PLUM, 4, 22, 21, 22)
    outlined(brush, BLUE, 2, 20, 4, 5)
    if (look === 'half')
      return
    outlined(brush, BLUE, 20, 20, 4, 5)
    outlined(brush, YELLOW, 10, 11, 6, 5)
    brush.drawImage(look === 'towards' ? head() : look === 'left' ? mirrored(gull()) : gull(), look === 'towards' ? 8 : 4, 2)
  })
}
