import type { Figure } from '../draw'
import { CARDIGAN, LONG_APRON, SARI } from '../bodies/long'
import { APRON, JUMPER } from '../bodies/plain'
import { CHILD } from '../bodies/small'
import { INK } from '../draw'
import { BROWN, CAP_BACK, CAP_FRONT, CAP_SIDE, FAIR, ROUND_BACK, ROUND_FRONT, ROUND_SIDE, TAN, withRows } from '../heads'

/** The high street. */

/** Flat cap, white moustache. */
export const len: Figure = {
  head: {
    down: withRows(CAP_FRONT, { 10: 'KHsMMMSSMMMsHK', 11: '.KHMMMMMMMMHK.' }),
    up: CAP_BACK,
    right: withRows(CAP_SIDE, { 10: 'KHHHHHsSMMMMK.', 11: '.KHHHHHMMMMK..' }),
  },
  body: JUMPER,
  colours: { ...INK, ...FAIR, T: '#5E7A4A', t: '#405430', H: '#D9D6DE', M: '#EDEAEE', Y: '#7A5A86', y: '#573D63', L: '#6B5A48', F: '#3A2D28' },
}

/** Reading glasses, and an apron over the post office blue. */
export const pat: Figure = {
  head: {
    down: withRows(ROUND_FRONT, { 6: 'KHSGGGGGGGGSHK' }),
    up: ROUND_BACK,
    right: withRows(ROUND_SIDE, { 6: 'KHHHHHSSGGGGSK' }),
  },
  body: APRON,
  colours: { ...INK, ...TAN, H: '#8A3324', h: '#C45A3C', G: '#FFF3DC', Y: '#4F8FCB', y: '#33659B', A: '#FFF3DC', L: '#33456E', F: '#4A2E22' },
}

/** Ten, or so. Her feet are on the same line as everybody else's and the rest of her is not. */
export const wren: Figure = {
  head: {
    down: [
      '...KKKKKKKK...',
      '..KHHHHHHHHK..',
      '.KHHhhhHHHHHK.',
      '.KHHHHHHHHHHK.',
      '.KHHHHSSHHHHK.',
      '.KHSESSSSESHK.',
      '.KHSESSSSESHK.',
      '.KHPSSSSSSPHK.',
      '.KHsSSSSSSsHK.',
      '..KHSSSSSSHK..',
    ],
    up: [
      '...KKKKKKKK...',
      '..KHHHHHHHHK..',
      '.KHHhhhHHHHHK.',
      '.KHHHHHHHHHHK.',
      '.KHHHHHHHHHHK.',
      '.KHHHHHHHHHHK.',
      '.KHHHHHHHHHHK.',
      '.KHHHHHHHHHHK.',
      '.KHHHHHHHHHHK.',
      '..KHHHHHHHHK..',
    ],
    right: [
      '...KKKKKKKK...',
      '..KHHHHHHHHK..',
      '.KHHhhhHHHHHK.',
      '.KHHHHHHHHHHK.',
      '.KHHHHHSSSSSK.',
      '.KHHHHSSSESSK.',
      '.KHHHHSSSESSK.',
      '.KHHHHSSPSSSK.',
      '.KHHHHsSSSSSK.',
      '..KHHHHSSSSK..',
    ],
  },
  body: CHILD,
  colours: { ...INK, S: '#F4BC94', s: '#D99169', P: '#E98A74', H: '#E2A33C', h: '#F7CE74', G: '#E8604E', Y: '#FFF3DC', y: '#D8C9AC', L: '#2F6E8C', F: '#E8604E' },
}

/** Hair tied back in a hurry, and a long cardigan. */
export const marta: Figure = {
  head: {
    down: withRows(ROUND_FRONT, {
      1: '.KHHHHhHHHHHK.',
      2: 'KHHhhhHHHhhHHK',
      4: 'KHHHSSSHHHHHHK',
      5: 'KHHSSSSSSSHHHK',
      9: 'KHssSSSSSSssHK',
      10: '.KKSSSSSSSSKK.',
    }),
    up: withRows(ROUND_BACK, {
      4: 'KHHHHHRRHHHHHK',
      5: 'KHHHHKhHKHHHHK',
      6: 'KHHHHKhHKHHHHK',
      7: 'KHHHKhHHHKHHHK',
      8: 'KHHHKHHHHKHHHK',
      9: 'KHHHKHHHHKHHHK',
      10: '.KKKKHHHHKKKK.',
    }),
    right: withRows(ROUND_SIDE, {
      0: '...KKKKKKKKK..',
      1: '..KHHHHHHHHHK.',
      2: '.KHHhhhHHHHHHK',
      3: '.KHHHHHHHHHHHK',
      4: 'KRRHHHHHHHSSSK',
      5: 'KHHKHHHSSSSSSK',
      6: 'KHHKHHSSSSESSK',
      7: 'KhHKHHSSSSESSK',
      8: 'KHHKHHSSSPSSSK',
      9: 'KHHKKHsSSSSSSK',
      10: '.KK..KSSSSSSK.',
    }),
  },
  over: { up: ['.....KHHK.....', '......KK......'] },
  body: CARDIGAN,
  colours: { ...INK, S: '#DDA27C', s: '#B87A56', P: '#D9785F', H: '#5A3827', h: '#8A5A3C', R: '#F2B53A', Y: '#D8789A', y: '#AE5376', A: '#FFF8EA', a: '#D9CDBB', L: '#4C78A8', F: '#6B4A3A' },
}

/** Works nights. His eyes are open as far as they go. */
export const dev: Figure = {
  head: {
    down: withRows(ROUND_FRONT, {
      5: 'KHHHSSHHSSSHHK',
      6: 'KHSSsSSSSsSSHK',
    }),
    up: ROUND_BACK,
    right: withRows(ROUND_SIDE, { 6: 'KHHHHHSSSSsSSK' }),
  },
  body: JUMPER,
  colours: { ...INK, S: '#976341', s: '#724530', P: '#A95B45', H: '#1C182C', h: '#393553', Y: '#443D69', y: '#312B4D', L: '#534D78', F: '#8498F4' },
}

/** Silver hair in a low bun, gold at her ears, and a sari on any day of the week. */
export const mrsLall: Figure = {
  head: {
    down: withRows(ROUND_FRONT, {
      1: '.KHHHHHhHHHHK.',
      2: 'KHHhhHHhHHhHHK',
      4: 'KHHHHSSSSHHHHK',
      5: 'KHHSSSSSSSSHHK',
      9: 'KGsSSSSSSSSsGK',
      10: '.KKSSSSSSSSKK.',
    }),
    up: withRows(ROUND_BACK, {
      5: 'KHHHKKKKKKHHHK',
      6: 'KHHKHhhHHHKHHK',
      7: 'KHHKHHHHHHKHHK',
      8: 'KHHKHHHHHHKHHK',
      9: 'KGHKHHHHHHKHGK',
      10: '.KKKKKKKKKKKK.',
    }),
    right: [
      '...KKKKKKKKK..',
      '..KHHHHHHHHHK.',
      '.KHHhhhhHHHHHK',
      '.KHHHHHHHHHHHK',
      '.KHHHHHHHHSSSK',
      '.KKKHHHSSSSSSK',
      'KHhHKHHSSSESSK',
      'KHHHKHHSSSESSK',
      'KHHHKHSSSPSSSK',
      '.KKKHGsSSSSSSK',
      '...KKKSSSSSSK.',
    ],
  },
  body: SARI,
  colours: { ...INK, S: '#B57A50', s: '#8C5636', P: '#BE6650', H: '#A9A3B5', h: '#D9D6DE', G: '#F2C14E', Y: '#1F7F86', y: '#135A66', A: '#B0305C', F: '#F2C14E' },
}

/** A bright band to keep her hair out of the soup, a plait down her back, and a long apron. */
export const sunita: Figure = {
  head: {
    down: withRows(ROUND_FRONT, {
      2: 'KHHHHhhhHHHHHK',
      3: 'KRrrrRRRRRRRRK',
      4: 'KRRRRRRRRRRRRK',
      5: 'KHHSSSSSSSSHHK',
      9: 'KGsSSSSSSSSsGK',
      10: '.KKSSSSSSSSKK.',
    }),
    up: withRows(ROUND_BACK, { 2: 'KHHHHhhhHHHHHK', 3: 'KRrrrRRRRRRRRK', 4: 'KRRRRRRRRRRRRK', 9: 'KHHHHHhhHHHHHK', 10: '.KKHHHhhHHHKK.' }),
    right: withRows(ROUND_SIDE, { 2: 'KHHHHhhhHHHHHK', 3: 'KRrrrRRRRRRRRK', 4: 'KRRRRRRRRRRRRK', 9: 'KHHHHGsSSSSSSK', 10: '.KHHHHSSSSSSK.' }),
  },
  over: {
    up: ['.KKKKHhhHKKKK.', '....KhHHhK....', '....KHhhHK....', '....KhHHhK....', '.....KRRK.....', '......KK......'],
    right: ['.KHhK.........', '.KhHK.........', '.KHhK.........', '.KRRK.........', '..KK..........'],
  },
  body: LONG_APRON,
  colours: { ...INK, ...BROWN, S: '#A9693F', s: '#82492C', P: '#B85B48', H: '#241A2B', h: '#574360', R: '#3DB5AC', r: '#8FE0D2', G: '#F2C14E', Y: '#D1477A', y: '#9C2F5B', A: '#F3EAD8', a: '#CFBFA3', L: '#6B2F56', F: '#33456E' },
}
