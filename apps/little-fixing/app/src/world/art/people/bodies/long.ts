import type { Body } from '../draw'
import { PLAIN_FRONT, SIDE_TROUSERS, TROUSERS } from './plain'

/** Clothes that hang below the waist. */

/** A cook's apron: down to the shins, tied behind. */
export const LONG_APRON: Body = {
  front: [
    '.KKYYYYYYYYKK.',
    'KYYYAYYYYAYYYK',
    'KYYAAAAAAAAYYK',
    'KYYAAAAAAAAYYK',
    'KSSAAaaaaAASSK',
    'KSSAAAAAAAASSK',
  ],
  back: [
    '.KKYYYYYYYYKK.',
    'KYYYYYYYYYYYYK',
    'KYYYYYYYYYYYYK',
    'KYYyyyyyyyyYYK',
    'KSSAAAaaAAASSK',
    'KSSyyyAAyyySSK',
  ],
  side: [
    '..KKYYYYYYYK..',
    '...KYYyyyYYK..',
    '...KYYyyyYAK..',
    '...KYYyyyAAK..',
    '...KaayyyAAK..',
    '...KyySSSAAK..',
  ],
  frontLegs: {
    stand: [
      '.KKAAAAAAAAKK.',
      '..KAAAAAAAAK..',
      '..KaaaaaaaaK..',
      '..KFFFFKFFFFK.',
      '...KKKK.KKKK..',
    ],
    left: [
      '.KKAAAAAAAAKK.',
      '..KAAAAAAAAK..',
      '..KaaaaaaaaK..',
      '..KFFFFKFFFFK.',
      '..KFFFFKKKKK..',
      '...KKKK.......',
    ],
    right: [
      '.KKAAAAAAAAKK.',
      '..KAAAAAAAAK..',
      '..KaaaaaaaaK..',
      '..KFFFFKFFFFK.',
      '...KKKKKFFFFK.',
      '........KKKK..',
    ],
  },
  sideLegs: {
    stand: [
      '....KLLAAAK...',
      '....KLLAAAK...',
      '....KFFaaaFK..',
      '....KFFFFFFK..',
      '.....KKKKKK...',
    ],
    left: [
      '..KLyyyyAAAAK.',
      '..KLLLKKAAAAK.',
      '..KLLLK.KaaaaK',
      '..KFFFFKKFFFFK',
      '..KFFFFK.KKKK.',
      '...KKKK.......',
    ],
    right: [
      '..KLyyyyAAAAK.',
      '..KLLLKKAAAAK.',
      '..KFFFK.KaaaK.',
      '..KFFFFKKFFFFK',
      '...KKKK.KFFFFK',
      '.........KKKK.',
    ],
  },
}

/** A long cardigan, open over a shirt and hanging past the hips. */
export const CARDIGAN: Body = {
  front: [
    '.KKYYAAAAYYKK.',
    'KYYYYAAAAYYYYK',
    'KYYYYAAAAYYYYK',
    'KYYYYAAAAYYYYK',
    'KSSYYaaaaYYSSK',
    'KSSYYaaaaYYSSK',
  ],
  back: PLAIN_FRONT,
  side: [
    '..KKYYYYYYAK..',
    '...KYYyyyYAK..',
    '...KYYyyyYAK..',
    '...KYYyyyYAK..',
    '...KYYyyyYaK..',
    '...KYYSSSYaK..',
  ],
  frontLegs: {
    ...TROUSERS,
    stand: ['.KKYYLLKLLYYK.', ...['..KyyLLKLLyyK.'], ...TROUSERS.stand.slice(2)],
    left: ['.KKYYLLKLLYYK.', '..KyyLLKLLyyK.', ...TROUSERS.left.slice(2)],
    right: ['.KKYYLLKLLYYK.', '..KyyLLKLLyyK.', ...TROUSERS.right.slice(2)],
  },
  sideLegs: {
    stand: ['...KYYYYYLLK..', '...KyyyyyLK...', ...SIDE_TROUSERS.stand.slice(2)],
    left: ['..KYYYYYYLLLK.', '..KyyyyKKLLLK.', ...SIDE_TROUSERS.left.slice(2)],
    right: ['..KYYYYYYLLLK.', '..KyyyyKKLLLK.', ...SIDE_TROUSERS.right.slice(2)],
  },
}

/** A coat to the shins with two rows of buttons. */
export const LONG_COAT: Body = {
  front: [
    '.KKYYYYYYYYKK.',
    'KYYYYYYYYYYYYK',
    'KYYYGYYYYGYYYK',
    'KYYYYYYYYYYYYK',
    'KGGyGyyyyGyGGK',
    'KSSyyyyyyyySSK',
  ],
  back: [
    '.KKYYYYYYYYKK.',
    'KYYYYYYYYYYYYK',
    'KYYYYYYYYYYYYK',
    'KYYYYYYYYYYYYK',
    'KGGyyyyyyyyGGK',
    'KSSyyyyyyyySSK',
  ],
  side: [
    '..KKYYYYYYYK..',
    '...KYYyyyYYK..',
    '...KYYyyyYGK..',
    '...KYYyyyYYK..',
    '...KYYGGGYGK..',
    '...KYYSSSYYK..',
  ],
  frontLegs: {
    stand: [
      '.KKYYYYYYYYKK.',
      '..KYYYYyYYYYK.',
      '..KyyyyKyyyyK.',
      '..KFFFFKFFFFK.',
      '...KKKK.KKKK..',
    ],
    left: [
      '.KKYYYYYYYYKK.',
      '..KYYYYyYYYYK.',
      '..KyyyyKyyyyK.',
      '..KFFFFKFFFFK.',
      '..KFFFFKKKKK..',
      '...KKKK.......',
    ],
    right: [
      '.KKYYYYYYYYKK.',
      '..KYYYYyYYYYK.',
      '..KyyyyKyyyyK.',
      '..KFFFFKFFFFK.',
      '...KKKKKFFFFK.',
      '........KKKK..',
    ],
  },
  sideLegs: {
    stand: [
      '...KYYYYYYYK..',
      '...KYYYYYYYK..',
      '...KyyyyyyyK..',
      '....KFFFFFFK..',
      '.....KKKKKK...',
    ],
    left: [
      '...KYYYYYYYK..',
      '..KYYYYYYYYYK.',
      '..KyyyyyyyyyK.',
      '..KFFFFKKFFFFK',
      '..KFFFFK.KKKK.',
      '...KKKK.......',
    ],
    right: [
      '...KYYYYYYYK..',
      '..KYYYYYYYYYK.',
      '..KyyyyyyyyyK.',
      '..KFFFFKKFFFFK',
      '...KKKK.KFFFFK',
      '.........KKKK.',
    ],
  },
}

/** A sari: one end up over the shoulder, and pleats to the floor with a gold hem. `A` is the blouse. */
export const SARI: Body = {
  front: [
    '.KKAYYYYYYYKK.',
    'KAAAGYYYYYYYYK',
    'KAAAAGYYYYYYYK',
    'KAAAAAGYYYYYYK',
    'KSSyyyyGYYYYYK',
    'KSSyyyyyGGGGSK',
  ],
  back: [
    '.KKYYYYYYYAKK.',
    'KYYYYYYYYGAAAK',
    'KYYYYYYYYGAAAK',
    'KYYYYYYYYGAAAK',
    'KYYYYYYYYGySSK',
    'KSYYYYYYYGySSK',
  ],
  side: [
    '..KKYYYYYYYK..',
    '...KYYAAAYYK..',
    '...KYYAAAYYK..',
    '...KYYAAAYYK..',
    '...KYGGGGYYK..',
    '...KYySSSyyK..',
  ],
  frontLegs: {
    stand: [
      '.KKYYyYyYyYKK.',
      '.KYYyYyYyYyYK.',
      '.KYYyYyYyYyYK.',
      '.KGGGGGGGGGGK.',
      '..KKKKKKKKKK..',
    ],
    left: [
      '.KKYYyYyYyYKK.',
      '.KYYyYyYyYyYK.',
      '.KYYyYyYyYyYK.',
      '.KGGGGGGGGGGK.',
      '..KKFFFKKKKK..',
      '....KKK.......',
    ],
    right: [
      '.KKYYyYyYyYKK.',
      '.KYYyYyYyYyYK.',
      '.KYYyYyYyYyYK.',
      '.KGGGGGGGGGGK.',
      '..KKKKKFFFKK..',
      '.......KKK....',
    ],
  },
  sideLegs: {
    stand: [
      '...KYYyYyYyK..',
      '..KYYyYyYyYK..',
      '..KYYyYyYyYK..',
      '..KGGGGGGGGFK.',
      '...KKKKKKKKK..',
    ],
    left: [
      '...KYYyYyYyK..',
      '..KYYyYyYyYK..',
      '..KYYyYyYyYYK.',
      '..KGGGGGGGGGK.',
      '...KKKKKKFFFK.',
      '.........KKK..',
    ],
    right: [
      '...KYYyYyYyK..',
      '..KYYyYyYyYK..',
      '.KYYYyYyYyYK..',
      '.KGGGGGGGGGFK.',
      '..KFFKKKKKKK..',
      '...KK.........',
    ],
  },
}

/** A jumper and a skirt to the knee. */
export const SKIRT: Body = {
  front: PLAIN_FRONT,
  side: [
    '..KKYYYYYYYK..',
    '...KYYyyyYYK..',
    '...KYYyyyYYK..',
    '...KYYyyyYYK..',
    '...KyyyyyyyK..',
    '...KLLSSSLLK..',
  ],
  frontLegs: {
    stand: ['.KKLLLLLLLLKK.', '.KLLLLLLLLLLK.', '.KKKKSSKSSKKK.', '..KFFFFKFFFFK.', '...KKKK.KKKK..'],
    left: ['.KKLLLLLLLLKK.', '.KLLLLLLLLLLK.', '.KKKKSSKSSKKK.', '...KKSSKFFFFK.', '..KFFFFKKKKK..', '...KKKK.......'],
    right: ['.KKLLLLLLLLKK.', '.KLLLLLLLLLLK.', '.KKKKSSKSSKKK.', '..KFFFFKSSKK..', '...KKKKKFFFFK.', '........KKKK..'],
  },
  sideLegs: {
    stand: ['...KLLLLLLLK..', '..KLLLLLLLLLK.', '...KKKSSSKKK..', '....KFFFFFFK..', '.....KKKKKK...'],
    left: ['...KLLLLLLLK..', '..KLLLLLLLLLK.', '..KKKKKKKKKKK.', '..KSSKK.KFFFFK', '..KFFFFK.KKKK.', '...KKKK.......'],
    right: ['...KLLLLLLLK..', '..KLLLLLLLLLK.', '..KKKKKKKKKKK.', '..KFFFFK.KSSK.', '...KKKK.KFFFFK', '.........KKKK.'],
  },
}
