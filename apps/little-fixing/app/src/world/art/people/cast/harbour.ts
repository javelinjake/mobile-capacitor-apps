import type { Figure } from '../draw'
import { LONG_COAT } from '../bodies/long'
import { JUMPER, OVERALLS } from '../bodies/plain'
import { INK } from '../draw'
import { FAIR, ROUND_BACK, ROUND_FRONT, ROUND_SIDE, TAN, withRows } from '../heads'

/** The harbour. */

/** A sea-blue headscarf, and the harbourmaster's coat with every button done up. */
export const noor: Figure = {
  head: {
    down: [
      '..KKKKKKKKKK..',
      '.KTTTTTTTTTTK.',
      'KTTiiiiTTTTTTK',
      'KTTTTTTTTTTTTK',
      'KTTTSSSSSSTTTK',
      'KTTSSSSSSSSTTK',
      'KTTSESSSSESTTK',
      'KTTSESSSSESTTK',
      'KTTPSSSSSSPTTK',
      'KTTTSSSSSSTTTK',
      '.KTTTTTTTTTTK.',
    ],
    up: [
      '..KKKKKKKKKK..',
      '.KTTTTTTTTTTK.',
      'KTTiiiiTTTTTTK',
      ...Array.from({ length: 7 }, () => 'KTTTTTTTTTTTTK'),
      '.KTTTTTTTTTTK.',
    ],
    right: [
      '..KKKKKKKKKK..',
      '.KTTTTTTTTTTK.',
      'KTTiiiiTTTTTTK',
      'KTTTTTTTTTTTTK',
      'KTTTTTTTTTTTTK',
      'KTTTTTSSSSSSSK',
      'KTTTTTSSSSESSK',
      'KTTTTTSSSSESSK',
      'KTTTTTSSSPSSSK',
      'KTTTTTsSSSSSSK',
      '.KTTTTTTTTTSK.',
    ],
  },
  over: {
    down: ['..KTTTTTTTTK..', '...KiiiiiiK...'],
    up: ['..KTTTTTTTTK..', '..KTTTTTTTTK..', '...KiiiiiiK...'],
    right: ['..KTTTTTTTTK..', '...iiiiiiii...'],
  },
  body: LONG_COAT,
  colours: { ...INK, ...TAN, T: '#2F6E8C', i: '#4E98B6', Y: '#33456E', y: '#23304E', G: '#F2C14E', F: '#1A2338' },
}

/** Yellow oilskins, top to toe, and hair the wind has been at. */
export const mags: Figure = {
  head: {
    down: withRows(ROUND_FRONT, {
      1: '.KHHHHHhhHHHK.',
      4: 'KHHHHHHSSHHHHK',
      5: 'KHHHSSSSSSSHHK',
      10: 'KHHSSSSSSSSHHK',
    }),
    up: withRows(ROUND_BACK, { 10: 'KHHHHHHHHHHHHK' }),
    right: withRows(ROUND_SIDE, { 10: 'KHHHHHHSSSSSK.' }),
  },
  over: {
    down: ['KHHK......KHHK', 'KHHK......KHHK', 'KHHK......KHHK', '.KK........KK.'],
    up: ['KHHHHHHHHHHHHK', 'KHHHHHHHHHHHHK', 'KHHhHHHHHhHHHK', 'KYHHYHHHYYHHYK'],
    right: ['KHHHHH........', 'KHHHH.........', 'KHHHH.........', '.KKK..........'],
  },
  body: JUMPER,
  colours: { ...INK, S: '#DDA584', s: '#B2775C', P: '#D8604F', H: '#C86B2F', h: '#E9A05E', Y: '#E3BC3C', y: '#B98C2B', L: '#D0A633', F: '#2F6E8C' },
}

/** A woolly hat, a great deal of beard, and dungarees with things in the pockets. */
export const dov: Figure = {
  head: {
    down: [
      '...KKKKKKKK...',
      '..KTTTTTTTTK..',
      '.KTTTTTTTTTTK.',
      'KTTTTTTTTTTTTK',
      'KtTtTtTtTtTtTK',
      'KtttttttttttTK',
      'KHSSSSSSSSSSHK',
      'KHSSESSSSESSHK',
      'KHSSESSSSESSHK',
      'KHSPSSSSSSPSHK',
      'KHHHHHSSHHHHHK',
      '.KHHHHHHHHHHK.',
    ],
    up: [
      '...KKKKKKKK...',
      '..KTTTTTTTTK..',
      '.KTTTTTTTTTTK.',
      'KTTTTTTTTTTTTK',
      'KtTtTtTtTtTtTK',
      'KtttttttttttTK',
      ...Array.from({ length: 5 }, () => 'KHHHHHHHHHHHHK'),
      '.KHHHHHHHHHHK.',
    ],
    right: [
      '...KKKKKKKK...',
      '..KTTTTTTTTK..',
      '.KTTTTTTTTTTK.',
      'KTTTTTTTTTTTTK',
      'KtTtTtTtTtTtTK',
      'KtttttttttttTK',
      'KHHHHSSSSSSSSK',
      'KHHHHHSSSSESSK',
      'KHHHHHSSSSESSK',
      'KHHHHHHSSPSSSK',
      'KHHHHHHHHHHSSK',
      '.KHHHHHHHHHHK.',
    ],
  },
  over: { down: ['..KKHHHHHHKK..'], right: ['..KKYYYHHHHK..'] },
  body: OVERALLS,
  colours: { ...INK, S: '#D9A07A', s: '#B47755', P: '#D0705A', H: '#3F2A26', T: '#C9572F', t: '#97391F', Y: '#EADFC6', y: '#C3B392', L: '#4A6FA5', G: '#F2C14E', F: '#5A3A28' },
}

/** Nineteen, and blue this month. */
export const kit: Figure = {
  head: {
    down: withRows(ROUND_FRONT, { 4: 'KHHHHHHHHHHSHK', 5: 'KHHHHHHSSSSSHK', 6: 'KHSHESSSSESSHK' }),
    up: ROUND_BACK,
    right: ROUND_SIDE,
  },
  body: JUMPER,
  colours: { ...INK, ...FAIR, H: '#5EBAC4', h: '#A3DFE7', Y: '#FFF3DC', y: '#D8C9AC', L: '#49416F', F: '#E8604E' },
}
