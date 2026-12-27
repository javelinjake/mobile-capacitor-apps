import type { VillagePerson } from '@ld/little-fixing-core'
import type { Figure } from '../../draw'
import { CARDIGAN, LONG_COAT } from '../../bodies/long'
import { APRON } from '../../bodies/plain'
import { INK } from '../../draw'
import { BROWN, CAP_BACK, CAP_FRONT, CAP_SIDE, FAIR, ROUND_BACK, ROUND_FRONT, ROUND_SIDE, TAN, withRows } from '../../heads'

/** Great Wobbling. */

/** A driver’s cap, a red coat to match the car, and one long plait, which is always hanging straight down. That is how you can tell. */
const morwenna: Figure = {
  head: { down: CAP_FRONT, up: CAP_BACK, right: CAP_SIDE },
  over: {
    down: ['KHK...........', 'KhK...........', 'KHK...........', 'KhK...........', 'KYK...........', '.K............'],
    up: ['.....KHHK.....', '.....KhHK.....', '.....KHHK.....', '.....KHhK.....', '.....KHHK.....', '.....KYYK.....', '......KK......'],
    right: ['KHHK..........', 'KHhK..........', 'KHHK..........', 'KhHK..........', 'KYYK..........', '.KK...........'],
  },
  body: LONG_COAT,
  colours: { ...INK, ...BROWN, H: '#2E2A3E', h: '#5A5280', T: '#C94A3C', t: '#F2C14E', Y: '#D8503E', y: '#A83A34', G: '#F2C14E', L: '#33456E', F: '#1A2338' },
}

/** The same hair as Dot, parted on the other side, and a green apron. */
const stan: Figure = {
  head: {
    down: withRows(ROUND_FRONT, { 0: '...KKKKKKKKK..', 1: '.KKHHHHHHHHHK.', 2: 'KHHHhhhHHHHHHK', 4: 'KHHHSHHHHHHHHK', 5: 'KHHSSSSSSSSSHK' }),
    up: ROUND_BACK,
    right: withRows(ROUND_SIDE, { 4: 'KHHHHHHHHHHHSK' }),
  },
  body: APRON,
  colours: { ...INK, ...FAIR, H: '#B9B2C5', h: '#EFEAF6', Y: '#F3E3C2', y: '#D8C39A', A: '#2F8A57', a: '#236B44', L: '#5A5280', F: '#4A3428' },
}

/** The same hair as Stan, parted on the other side, with a pencil in it, and everything in the pockets of a yellow cardigan. */
const dot: Figure = {
  head: {
    down: withRows(ROUND_FRONT, { 0: '..KKKKKKKKK...', 1: '.KHHHHHHHHHKK.', 2: 'KHHHHHHhhhHHHK', 4: 'KHHHHHHHHSHHHK', 5: 'KHSSSSSSSSSHHK', 10: 'KHHSSSSSSSSHHK' }),
    up: withRows(ROUND_BACK, { 5: 'KHOOOOOOOOGHHK', 10: 'KHHHHHHHHHHHHK' }),
    right: withRows(ROUND_SIDE, { 5: 'KHOOOOGSSSSSSK', 10: 'KHHHHHSSSSSSK.' }),
  },
  body: CARDIGAN,
  colours: { ...INK, ...TAN, H: '#B9B2C5', h: '#EFEAF6', O: '#E8641C', G: '#FFE09A', Y: '#F2B53A', y: '#C98622', A: '#FFF3DC', a: '#D8C9AC', C: '#E8604E', L: '#8E5BB0', l: '#6A3F8C', F: '#5B3426' },
}

export const greatWobbling = { Morwenna: morwenna, Stan: stan, Dot: dot } satisfies Partial<Record<VillagePerson, Figure>>
