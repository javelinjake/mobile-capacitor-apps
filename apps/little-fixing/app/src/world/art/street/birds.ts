import type { Brush } from '../paint'
import { line, oval } from '../kit/shapes'
import { box, picture, PLUM, stamp } from '../paint'

/** The birds of the high street: two pigeons, and the pair who took the tram for a nest. */

const PIGEON = { K: PLUM, G: '#8C9AB8', L: '#B4C0D6', D: '#6B7898', N: '#4FA58C', O: '#F2B53A', P: '#E88A7A' }

const PIGEONS = {
  stands: [
    '........KKK.',
    '.......KGGGK',
    '.......KGKGO',
    '..KKKKKKNNK.',
    '.KLLLLGGNNK.',
    'KDDLLLLGGGK.',
    '.KKGGGGGGK..',
    '...KKKKKK...',
    '....P..P....',
  ],
  pecks: [
    '............',
    '............',
    '...KKKKK....',
    '.KKLLLLGK...',
    'KDDLLLLGGK..',
    '.KKGGGGNNKK.',
    '...KKKKNGGGK',
    '....P.PKGKGK',
    '....P.P.KOK.',
  ],
  flaps: [
    '..KK........',
    '..KLK...KKK.',
    '..KLLK.KGGGK',
    '...KLLKKGKGO',
    '.KKKLLLGNNK.',
    'KDDGGLGGNNK.',
    '.KKGGGGGGK..',
    '...KKKKKK...',
    '............',
  ],
  glides: [
    '............',
    '........KKK.',
    '.......KGGGK',
    '..KKKKKKGKGO',
    'KKDGGGGGNNK.',
    'KDLLLLGGNNK.',
    '.KLLLGGGGK..',
    '..KLLKKKK...',
    '...KK.......',
  ],
} as const

export type PigeonLook = keyof typeof PIGEONS

/** 12 by 9, facing right. */
export function paintPigeon(look: PigeonLook) {
  return picture(12, 9, brush => stamp(brush, PIGEONS[look], PIGEON))
}

/** What the tram had on its roof for years, moved with great care to the top of its stop. 20 by 15. */
export function paintNest(look: 'sitting' | 'looking' | 'chicks' | 'cheeping') {
  return picture(20, 15, (brush) => {
    const isGrown = look === 'chicks' || look === 'cheeping'
    if (isGrown) {
      const open = look === 'cheeping'
      for (const [x, y] of [[2, open ? 2 : 3], [7, open ? 0 : 1], [13, open ? 2 : 3]] as const)
        chick(brush, x, y, open)
    }
    else {
      sittingGull(brush, look === 'looking')
    }
    oval(brush, PLUM, 0, 8, 20, 7)
    oval(brush, '#A98A66', 1, 9, 18, 5)
    line(brush, '#7A5A3C', 2, 11, 17, 10)
    line(brush, '#C7A980', 4, 13, 14, 12)
    // The ends of it, sticking out.
    for (const [x, y] of [[0, 8], [18, 7], [2, 14], [17, 13]] as const)
      box(brush, '#7A5A3C', x, y, 2, 1)
  })
}

function sittingGull(brush: Brush, isLookingBack: boolean) {
  stamp(brush, isLookingBack
    ? ['....KKK......', '...KWWWK.....', '..KWWKWK.....', '..KWWWWKOO...', '..KWWWWWKKKK.', '..KWWWGGGGGGK', '...KWWWGGGGK.', '...KKKKKKKK..']
    : ['.....KKK.....', '....KWWWK....', '....KWKWWK...', '..OOKWWWWK...', '....KWWWWKKK.', '...KWWWGGGGGK', '...KWWWWGGGK.', '...KKKKKKKK..'], { K: PLUM, W: '#FFFFFF', G: '#A9B4C2', O: '#F2B53A' }, 3, 2)
}

function chick(brush: Brush, x: number, y: number, isOpen: boolean) {
  stamp(brush, isOpen
    ? ['.O.O.', '.OOO.', 'KDDDK', 'KKDKK', 'KDDDK', 'KDDDK', 'KDDDK', 'KDDDK']
    : ['.KKK.', 'KDDDK', 'KKDKK', 'KDODK', 'KDDDK', 'KDDDK', 'KDDDK'], { K: PLUM, D: '#D9D2C4', O: '#F2B53A' }, x, y)
}
