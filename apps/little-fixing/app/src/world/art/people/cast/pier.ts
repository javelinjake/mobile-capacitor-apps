import type { Figure } from '../draw'
import { BRAIDED, JUMPER } from '../bodies/plain'
import { INK } from '../draw'
import { FAIR, ROUND_BACK, ROUND_FRONT, ROUND_SIDE, withRows } from '../heads'

/** The pier. */

/** Red coat, gold braid, yellow boots. */
export const olwen: Figure = {
  head: { down: ROUND_FRONT, up: ROUND_BACK, right: ROUND_SIDE },
  body: BRAIDED,
  colours: { ...INK, ...FAIR, H: '#8D2A4D', h: '#C1406C', G: '#FFD98B', Y: '#E8604E', y: '#B23F3A', L: '#3A2D52', F: '#F2B53A' },
}

/** Nothing on top, and a dark suit under it. */
export const mrCole: Figure = {
  head: {
    down: withRows(ROUND_FRONT, {
      1: '.KHSSSSSSSSHK.',
      2: 'KHHSwwSSSSSHHK',
      3: 'KHHSSSSSSSSHHK',
      4: 'KHHSSSSSSSSHHK',
    }),
    up: withRows(ROUND_BACK, {
      1: '.KHSSSSSSSSHK.',
      2: 'KHHSwwSSSSSHHK',
      3: 'KHHSSSSSSSSHHK',
      4: 'KHHHSSSSSSHHHK',
    }),
    right: withRows(ROUND_SIDE, {
      1: '.KHSSSSSSSSSK.',
      2: 'KHHHSwwSSSSSSK',
      3: 'KHHHHSSSSSSSSK',
      4: 'KHHHHSSSSSSSSK',
    }),
  },
  body: JUMPER,
  colours: { ...INK, S: '#D8BDB5', s: '#B2968D', P: '#C39E94', H: '#2D2433', w: '#EFDCD6', Y: '#4A3A5E', y: '#33274A', L: '#33274A', F: '#1B1626' },
}
