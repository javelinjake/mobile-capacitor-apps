import type { Figure } from '../draw'
import { BRAIDED, JUMPER } from '../bodies/plain'
import { WITH_STICK } from '../bodies/small'
import { INK } from '../draw'
import { BROWN, CAP_BACK, CAP_FRONT, CAP_SIDE, FAIR, ROUND_BACK, ROUND_FRONT, ROUND_SIDE, TAN, withRows } from '../heads'

/** The allotments, the station and the observatory. */

const BRIM = { crown: ['...KKKKKKKK...', '..KTTTTTTTTK..', '..KTTTTTTTTK..', '..KTTTTTTTTK..'], brim: ['KTTTTTTTTTTTTK', 'KttttttttttttK'] }

/** A straw hat and a beard to go with it. */
export const fitz: Figure = {
  head: {
    down: [
      ...BRIM.crown,
      '.KHttttttttHK.',
      ...BRIM.brim,
      '.KHSSSSSSSSHK.',
      '.KHSESSSSESHK.',
      '.KHSESSSSESHK.',
      '.KHPSSSSSSPHK.',
      '.KHMMMSSMMMHK.',
      '..KMMMMMMMMK..',
    ],
    up: [
      ...BRIM.crown,
      '.KHttttttttHK.',
      ...BRIM.brim,
      ...Array.from({ length: 5 }, () => '.KHHHHHHHHHHK.'),
      '..KHHHHHHHHK..',
    ],
    right: [
      ...BRIM.crown,
      '.KHttttttttHK.',
      ...BRIM.brim,
      '.KHHHHSSSSSSK.',
      '.KHHHHSSSESSK.',
      '.KHHHHSSSESSK.',
      '.KHHHHSSPSSSK.',
      '.KHHHHHSMMMMK.',
      '..KHHHMMMMMK..',
    ],
  },
  body: JUMPER,
  colours: { ...INK, ...FAIR, T: '#EBCB7A', t: '#B98F3E', H: '#E2DEEA', M: '#F4F1F8', Y: '#7FA75A', y: '#5B7F3D', L: '#8A6B4B', F: '#3E5A2F' },
}

/** Dressed for the bees, veil and all (`V`). */
export const joyce: Figure = {
  head: {
    down: [
      ...BRIM.crown,
      '.KVvvvvttttVK.',
      ...BRIM.brim,
      '.KVSSSSSSSSVK.',
      '.KVSESSSSESVK.',
      '.KVSESSSSESVK.',
      '.KVPSSSSSSPVK.',
      '.KVsSSSSSSsVK.',
      '..KVSSSSSSVK..',
    ],
    up: [
      ...BRIM.crown,
      '.KVvvvvttttVK.',
      ...BRIM.brim,
      ...Array.from({ length: 5 }, () => '.KVVVVVVVVVVK.'),
      '..KVVVVVVVVK..',
    ],
    right: [
      ...BRIM.crown,
      '.KVvvvvttttVK.',
      ...BRIM.brim,
      '.KVVVVSSSSSSK.',
      '.KVVVVSSSESSK.',
      '.KVVVVSSSESSK.',
      '.KVVVVSSPSSSK.',
      '.KVVVVsSSSSSK.',
      '..KVVVVSSSSK..',
    ],
  },
  body: JUMPER,
  colours: { ...INK, S: '#6F452F', s: '#51311E', P: '#8A4A39', T: '#FFF3DC', t: '#CDBF9A', V: '#D8D4DE', v: '#F4F1F8', Y: '#FFF3DC', y: '#D8C9AC', L: '#D8C9AC', F: '#8A6B4B' },
}

/** In uniform, trains or no trains. */
export const arthur: Figure = {
  head: { down: CAP_FRONT, up: CAP_BACK, right: CAP_SIDE },
  body: BRAIDED,
  colours: { ...INK, ...FAIR, T: '#1F395F', t: '#122540', H: '#C9C2D2', Y: '#1F395F', y: '#122540', G: '#F2C14E', L: '#1A2E50', F: '#1B1626' },
}

/** The guard's green, and his scarf done up for the wind. */
export const tomasz: Figure = {
  head: { down: CAP_FRONT, up: CAP_BACK, right: CAP_SIDE },
  over: { down: ['..KKRRRRRRKK..', '......RR......', '......RR......'] },
  body: JUMPER,
  colours: { ...INK, ...FAIR, T: '#2B8A6E', t: '#1E6A55', H: '#C9893A', R: '#F2B53A', Y: '#2B8A6E', y: '#1E6A55', L: '#33456E', F: '#F4EDE0' },
}

/** The first visitor: long black hair and a blue dress. */
export const ines: Figure = {
  head: {
    down: withRows(ROUND_FRONT, { 4: 'KHHHSSSSSSHHHK', 5: 'KHHSSSSSSSSHHK', 10: 'KHHSSSSSSSSHHK' }),
    up: withRows(ROUND_BACK, { 10: 'KHHHHHHHHHHHHK' }),
    right: withRows(ROUND_SIDE, { 10: 'KHHHHHHSSSSSK.' }),
  },
  over: {
    down: ['KHHK......KHHK', 'KHHK......KHHK', 'KHHK......KHHK', '.KK........KK.'],
    up: ['KHHHHHHHHHHHHK', 'KHHHHHHHHHHHHK', 'KHHHHHHHHHHHHK'],
    right: ['KHHHH.........', 'KHHHH.........', 'KHHHH.........', '.KKK..........'],
  },
  body: JUMPER,
  colours: { ...INK, ...TAN, H: '#1E1A2E', h: '#4A416F', Y: '#8F9FF3', y: '#4B6ADE', L: '#FFF3DC', F: '#E8604E' },
}

const BUN = ['....KKKKKK....', '...KHhhHHHK...', '...KHHHHHHK...', '..KKHHHHHHKK..']

/** Bex's nan: Bex's hair, sixty years on, and a stick she does not discuss. */
export const ida: Figure = {
  head: {
    down: [
      ...BUN,
      '.KHHHHHHHHHHK.',
      'KHHhhhhHHHHHHK',
      'KHHHHHHHHHHHHK',
      'KHSSSSSSSSSSHK',
      'KHSSESSSSESSHK',
      'KHSSESSSSESSHK',
      'KHSPSSSSSSPSHK',
      'KHsSSSSSSSSsHK',
      '.KHSSSSSSSSHK.',
    ],
    up: [
      ...BUN,
      '.KHHHHHHHHHHK.',
      'KHHhhhhHHHHHHK',
      ...Array.from({ length: 6 }, () => 'KHHHHHHHHHHHHK'),
      '.KHHHHHHHHHHK.',
    ],
    right: [
      ...BUN,
      '.KHHHHHHHHHHK.',
      'KHHhhhhHHHHHHK',
      'KHHHHHHHHHHHHK',
      'KHHHHHSSSSSSSK',
      'KHHHHHSSSSESSK',
      'KHHHHHSSSSESSK',
      'KHHHHHSSSPSSSK',
      'KHHHHHsSSSSSSK',
      '.KHHHHHSSSSSK.',
    ],
  },
  body: WITH_STICK,
  colours: { ...INK, ...BROWN, H: '#EDEEF4', h: '#FFFFFF', Y: '#5C7949', y: '#3F5730', L: '#593425', F: '#33263F', C: '#B07A45' },
}
