import type { Body } from '../draw'

/** Bodies that are not the usual height: a child, and somebody who leans. */

/** For somebody of ten: narrower, and three pixels nearer the ground. */
export const CHILD: Body = {
  front: [
    '..KKYYYYYYKK..',
    '.KYYYYYYYYYYK.',
    '.KYYGGGGGGYYK.',
    '.KYYYYYYYYYYK.',
    '.KSSyyyyyySSK.',
  ],
  side: [
    '...KYYYYYYK...',
    '...KYYyyYYK...',
    '...KYYyyYYK...',
    '...KYYyyYYK...',
    '...KyySSyyK...',
  ],
  frontLegs: {
    stand: [
      '..KKLLKKLLKK..',
      '..KFFFKKFFFK..',
      '..KFFFKKFFFK..',
      '...KKK..KKK...',
    ],
    left: [
      '..KKLLKKLLKK..',
      '...KLLKKLLK...',
      '..KFFFKKFFFK..',
      '..KFFFK.KKK...',
      '...KKK........',
    ],
    right: [
      '..KKLLKKLLKK..',
      '...KLLKKLLK...',
      '..KFFFKKFFFK..',
      '...KKK.KFFFK..',
      '........KKK...',
    ],
  },
  sideLegs: {
    stand: [
      '....KLLLLK....',
      '....KFFFFFK...',
      '....KFFFFFK...',
      '.....KKKKK....',
    ],
    left: [
      '..KLyyyyyyLK..',
      '..KLLKKKKLLK..',
      '..KFFFK.KFFFK.',
      '..KFFFK..KKK..',
      '...KKK........',
    ],
    right: [
      '..KLyyyyyyLK..',
      '..KLLKKKKLLK..',
      '..KFFFK.KFFFK.',
      '...KKK..KFFFK.',
      '.........KKK..',
    ],
  },
}

/** A cardigan on somebody who leans on a stick (`C`), held in the left hand. */
export const WITH_STICK: Body = {
  front: [
    '.KKYYYYYYYYKK.',
    'KYYYYYYYYYYYYK',
    'KYYYYYyyYYYYYK',
    'KYYyyyyyyyyYYK',
    'KSSyyyyyyyySSK',
  ],
  back: [
    '.KKYYYYYYYYKK.',
    'KYYYYYYYYYYYYK',
    'KYYYYYYYYYYYYK',
    'KYYyyyyyyyyYYK',
    'KSSyyyyyyyySSK',
  ],
  side: [
    '..KYYYYYYYKK..',
    '..KYYYyyyYYK..',
    '..KYYYyyyyyyKK',
    '..KYYYYyyyySCK',
    '..KyyyyyyyKKCK',
  ],
  frontLegs: {
    stand: [
      '.KKLLLKLLLKKCK',
      '..KLLLKLLLKKCK',
      '..KFFFKFFFKKCK',
      '..KFFFKFFFKKCK',
      '...KKK.KKK..K.',
    ],
    left: [
      '.KKLLLKLLLKKCK',
      '..KLLLKLLLKKCK',
      '..KLLLKFFFKKCK',
      '..KFFFKFFFKKCK',
      '..KFFFKKKK.KCK',
      '...KKK......K.',
    ],
    right: [
      '.KKLLLKLLLKKCK',
      '..KLLLKLLLKKCK',
      '..KFFFKLLLKKCK',
      '..KFFFKFFFKKCK',
      '...KKKKFFFK.K.',
      '.......KKK....',
    ],
  },
  sideLegs: {
    stand: [
      '...KLLLLLK.KCK',
      '...KLLLLLK.KCK',
      '...KFFFFFFKKCK',
      '...KFFFFFFKKCK',
      '....KKKKKK..K.',
    ],
    left: [
      '..KLyyyyyLKKCK',
      '..KLLLKLLLKKCK',
      '..KLLLKFFFFKCK',
      '..KFFFKFFFFKCK',
      '..KFFFKKKKKKCK',
      '...KKK......K.',
    ],
    right: [
      '..KLyyyyyLKKCK',
      '..KLLLKLLLKKCK',
      '..KFFFKLLLKKCK',
      '..KFFFKFFFFKCK',
      '...KKKKFFFFKK.',
      '.......KKKK...',
    ],
  },
}
