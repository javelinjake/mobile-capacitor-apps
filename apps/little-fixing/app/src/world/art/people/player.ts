import type { Body, Figure } from './draw'
import { CORAL, TEAL, YELLOW } from '../paint'
import { INK } from './draw'

/** The player and Bex, who share a jumper. */

const FRONT = [
  '.KYYYYYYYYYYK.',
  'KYYYYYYYYYYYYK',
  'KYYYYYYYYYYYYK',
  'KYYYYYYYYYYYYK',
  'KYKyyyyyyyyKYK',
  'KSKyyyyyyyyKSK',
]

const SIDE = [
  '..KYYYYYYYYK..',
  '.KYYYYYYYYYYK.',
  '.KYYYYyYYYYYK.',
  '.KYYYYyYYYYYK.',
  '.KyyyyKyyyyyK.',
  '.KyyySSyyyyyK.',
]

const JUMPER: Body = {
  front: FRONT,
  side: SIDE,
  frontLegs: {
    stand: [
      '.KKLLLLLLLLKK.',
      '..KLLLKKLLLK..',
      '..KFFFKKFFFK..',
      '..KFFFKKFFFK..',
      '...KKK..KKK...',
    ],
    left: [
      'KSKyyyyyyyyKSK',
      '.KKLLLLLLLLKK.',
      '..KLLLLKFFFK..',
      '..KLLLKKKKK...',
      '..KFFFK.......',
      '..KKKKK.......',
    ],
    right: [
      'KSKyyyyyyyyKSK',
      '.KKLLLLLLLLKK.',
      '..KFFFKLLLLK..',
      '...KKKKKLLLK..',
      '.......KFFFK..',
      '.......KKKKK..',
    ],
  },
  sideLegs: {
    stand: [
      '..KKLLLLLLKK..',
      '...KLLLLLLK...',
      '...KFFFFFFFK..',
      '...KFFFFFFFK..',
      '....KKKKKKK...',
    ],
    left: [
      '.KyyySSyyyyyK.',
      '..KKLLLLLLKK..',
      '.KLLLLKKLLLLK.',
      '.KFFLK..KLFFFK',
      '.KFFFK..KFFFFK',
      '..KKK....KKKK.',
    ],
    right: [
      '.KyyySSyyyyyK.',
      '..KKLLLLLLKK..',
      '...KLLLLLLK...',
      '..KFFKLLLK....',
      '...KKKFFFFK...',
      '.....KKKKK....',
    ],
  },
}

/** One fixed look: teal bobble hat, yellow jumper. */
export const PLAYER_COLOURS: Record<string, string> = {
  ...INK,
  W: '#FFF3DC',
  w: '#D8C9AC',
  T: TEAL,
  H: '#5FD0C2',
  D: '#137A78',
  R: '#6B3A2C',
  S: '#F4BC94',
  P: '#EE9A80',
  Y: YELLOW,
  y: '#C98622',
  L: '#3E4C86',
  F: '#F4EDE0',
}

export const player: Figure = {
  head: {
    down: [
      '.....KKKK.....',
      '....KWWWWK....',
      '..KKKWWWWKKK..',
      '.KTTTwWWwTTTK.',
      '.KTHHHTTTTTTK.',
      'KTTTTTTTTTTTTK',
      'KTTTTTTTTTTTTK',
      'KDDDDDDDDDDDDK',
      'KRRSSSSSSSSRRK',
      'KRSSESSSSESSRK',
      'KRSSESSSSESSRK',
      'KRPPSSSSSSPPRK',
      '.KRSSSSSSSSRK.',
      '.KKSSSSSSSSKK.',
    ],
    up: [
      '.....KKKK.....',
      '....KWWWWK....',
      '..KKKWWWWKKK..',
      '.KTTTwWWwTTTK.',
      '.KTHHHTTTTTTK.',
      'KTTTTTTTTTTTTK',
      'KTTTTTTTTTTTTK',
      'KDDDDDDDDDDDDK',
      'KRRRRRRRRRRRRK',
      'KRRRRRRRRRRRRK',
      'KRRRRRRRRRRRRK',
      'KRRRRRRRRRRRRK',
      '.KRRRRRRRRRRK.',
      '.KKRRRRRRRRKK.',
    ],
    right: [
      '.....KKKK.....',
      '....KWWWWK....',
      '..KKKWWWWKKK..',
      '.KTTTwWWwTTTK.',
      '.KTTTTHHHTTTK.',
      'KTTTTTTTTTTTTK',
      'KTTTTTTTTTTTTK',
      'KDDDDDDDDDDDDK',
      'KRRRRRRSSSSSSK',
      'KRRRRRSSSSESSK',
      'KRRRRRSSSSESSK',
      'KRRRRRSSSPPSSK',
      '.KRRRRSSSSSSK.',
      '.KKRRSSSSSSKK.',
    ],
  },
  body: JUMPER,
  colours: PLAYER_COLOURS,
}

/** Head and shoulders from the front, a letter to a pixel. The app's icon is drawn from this too (`brand/build.ts`). */
export const PLAYER_PORTRAIT = [...player.head.down, ...FRONT.slice(0, 4)]

export const bex: Figure = {
  head: {
    down: [
      '.....KKKK.....',
      '....KBhBBK....',
      '....KBBBBK....',
      '..KKKBBBBKKK..',
      '.KBBBBBBBBBBK.',
      'KBBhhhBBBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBSSSSSSBBBBK',
      'KBSSESSSSESSBK',
      'KBSSESSSSESSBK',
      'KBPPSSSSSSPPBK',
      '.KSSSSSSSSSSK.',
      '.KKSSSSSSSSKK.',
    ],
    up: [
      '.....KKKK.....',
      '....KBhBBK....',
      '....KBBBBK....',
      '..KKKBBBBKKK..',
      '.KBBBBBBBBBBK.',
      'KBBhhhBBBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBBBBBBBBBBBK',
      '.KBBBBBBBBBBK.',
      '.KKSSSSSSSSKK.',
    ],
    right: [
      '...KKKK.......',
      '..KBhBBK......',
      '..KBBBBKK.....',
      '..KBBBBBBKKK..',
      '.KBBBBBBBBBBK.',
      'KBBBBhhhBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBBBBBBBBBBBK',
      'KBBBBBBSSSSSSK',
      'KBBBBBSSSSESSK',
      'KBBBBBSSSSESSK',
      'KBBBBBSSSPPSSK',
      '.KBBBSSSSSSSK.',
      '.KKBSSSSSSSKK.',
    ],
  },
  body: JUMPER,
  colours: {
    ...INK,
    B: '#33223A',
    h: '#6A4A63',
    S: '#8E5A3C',
    P: '#A7643F',
    Y: CORAL,
    y: '#B23F3A',
    L: '#4A3A5E',
    F: YELLOW,
  },
}

/** Your head on the pillow, hat off, to lay over the bed. */
export const ASLEEP = [
  '..KKKKKKKKKKKK..',
  '.KRRRRRRRRRRRRK.',
  'KRRRRRRRRRRRRRRK',
  'KRRRRRRRRRRRRRRK',
  'KRRRRRRRRRRRRRRK',
  'KRRSSSSSSSSSSRRK',
  'KRRSSSSSSSSSSRRK',
  'KRRSSSSSSSSSSRRK',
  'KRRSSEESSEESSRRK',
  'KRRSPSSSSSSPSRRK',
  'KRRSSSSSSSSSSRRK',
  '.KRRRRRRRRRRRRK.',
  '..KKKKKKKKKKKK..',
]

/** Knees towards you, feet off the ground. */
export const LAP = [
  'KSSLLLLLLLLSSK',
  '.KLLLLKKLLLLK.',
  '..KLLLKKLLLK..',
  '..KFFFKKFFFK..',
  '..KFFFKKFFFK..',
  '...KKK..KKK...',
]

export const SITTING = [...player.head.down, ...FRONT.slice(0, 4), ...LAP]
