import type { Figure } from '../draw'
import { BRAIDED } from '../bodies/plain'
import { INK } from '../draw'
import { ROUND_BACK, ROUND_FRONT, ROUND_SIDE, withRows } from '../heads'

/** Whoever comes over in The Other Light. */

/** A knitted hat pulled well down, with hair getting out from under it, a very old jumper, and boots that have been in the sea. */
export const merrin: Figure = {
  head: {
    down: ['.....KKKK.....', '.....KtTK.....', ...withRows(ROUND_FRONT, {
      0: '..KKKTTTTKKK..',
      1: '.KTTTTTTTTTTK.',
      2: '.KTTTTTTTTTTK.',
      3: 'KtTtTtTtTtTtTK',
      4: 'KTtTtTtTtTtTtK',
      5: 'KHHSSSSSSSSHHK',
      8: 'KHSPSSSSSSPSHK',
      9: 'KHsSSSssSSSsHK',
      10: 'KHHSSSSSSSSHHK',
    })],
    up: ['.....KKKK.....', '.....KtTK.....', ...withRows(ROUND_BACK, {
      0: '..KKKTTTTKKK..',
      1: '.KTTTTTTTTTTK.',
      2: '.KTTTTTTTTTTK.',
      3: 'KtTtTtTtTtTtTK',
      4: 'KTtTtTtTtTtTtK',
      7: 'KHhHHHhHHHhHHK',
      10: 'KHHHHHHHHHHHHK',
    })],
    right: ['.....KKKK.....', '.....KtTK.....', ...withRows(ROUND_SIDE, {
      0: '..KKKTTTTKKK..',
      1: '.KTTTTTTTTTTK.',
      2: '.KTTTTTTTTTTK.',
      3: 'KtTtTtTtTtTtTK',
      4: 'KTtTtTtTtTtTtK',
      6: 'KHHhHHSSSSESSK',
      10: 'KHHHHHHSSSSSK.',
    })],
  },
  body: { ...BRAIDED, back: ['.KKYYYYYYYYKK.', 'KYYYYYYYYYYYYK', 'KYYGGGGGGGGYYK', 'KYYYYYYYYYYYYK', 'KSSyyyyyyyySSK', 'KSSyyyyyyyySSK'] },
  colours: { ...INK, S: '#B87A55', s: '#94593B', P: '#C8604C', T: '#D9653F', t: '#A9452B', H: '#D5D0DC', h: '#F2EFF5', Y: '#5F8FA8', y: '#41697F', G: '#F0E2C2', L: '#5A5068', F: '#E2B93B' },
}
