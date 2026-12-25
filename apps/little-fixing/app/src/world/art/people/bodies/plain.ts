import type { Body, Legs } from '../draw'

/**
 * Everyday clothes, by shape. Each person brings the colours: `Y` and `y` are the top and its shadow, `L` legs, `F` shoes,
 * `A` and `a` whatever is worn over or under it, `G` a trim, `S` hands.
 */

export const TROUSERS: Legs = {
  stand: [
    '.KKKLLLKLLLKK.',
    '...KLLLKLLLK..',
    '..KFFFFKFFFFK.',
    '..KFFFFKFFFFK.',
    '...KKKK.KKKK..',
  ],
  left: [
    '.KKKLLLKLLLKK.',
    '...KLLLKLLLK..',
    '...KLLLKFFFFK.',
    '..KFFFFKFFFFK.',
    '..KFFFFKKKKK..',
    '...KKKK.......',
  ],
  right: [
    '.KKKLLLKLLLKK.',
    '...KLLLKLLLK..',
    '..KFFFFKLLLK..',
    '..KFFFFKFFFFK.',
    '...KKKKKFFFFK.',
    '........KKKK..',
  ],
}

export const SIDE_TROUSERS: Legs = {
  stand: [
    '....KLLLLLK...',
    '....KLLLLLK...',
    '....KFFFFFFK..',
    '....KFFFFFFK..',
    '.....KKKKKK...',
  ],
  left: [
    '..KLyyyyyyyLK.',
    '..KLLLKKKLLLK.',
    '..KLLLK.KFFFFK',
    '..KFFFFKKFFFFK',
    '..KFFFFK.KKKK.',
    '...KKKK.......',
  ],
  right: [
    '..KLyyyyyyyLK.',
    '..KLLLKKKLLLK.',
    '..KFFFK.KLLLK.',
    '..KFFFFKKFFFFK',
    '...KKKK.KFFFFK',
    '.........KKKK.',
  ],
}

const SIDE = [
  '..KKYYYYYYYK..',
  '...KYYyyyYYK..',
  '...KYYyyyYYK..',
  '...KYYyyyYYK..',
  '...KyyyyyyyK..',
  '...KyySSSyyK..',
]

export const PLAIN_FRONT = [
  '.KKYYYYYYYYKK.',
  'KYYYYYYYYYYYYK',
  'KYYYYYYYYYYYYK',
  'KYYYYYYYYYYYYK',
  'KSSyyyyyyyySSK',
  'KSSyyyyyyyySSK',
]

/** A jumper or a shirt, and trousers. */
export const JUMPER: Body = { front: PLAIN_FRONT, side: SIDE, frontLegs: TROUSERS, sideLegs: SIDE_TROUSERS }

const STRIPED_FRONT = PLAIN_FRONT.map((row, index) => index === 2 ? 'KYYGGGGGGGGYYK' : row)

/** The same with a band of trim across the chest. */
export const BRAIDED: Body = { ...JUMPER, front: STRIPED_FRONT, back: PLAIN_FRONT }

/** A shop apron over a jumper. */
export const APRON: Body = {
  ...JUMPER,
  front: [
    '.KKYYYYYYYYKK.',
    'KYYYAAAAAAYYYK',
    'KYYYAAAAAAYYYK',
    'KYYYAAAAAAYYYK',
    'KSSyAAAAAAySSK',
    'KSSyAAAAAAySSK',
  ],
  back: PLAIN_FRONT,
  side: [
    '..KKYYYYYYYK..',
    '...KYYyyyYAK..',
    '...KYYyyyYAK..',
    '...KYYyyyYAK..',
    '...KyyyyyAAK..',
    '...KyySSSAAK..',
  ],
}

/** Dungarees over a jumper, with a brass button on the bib. */
export const OVERALLS: Body = {
  ...JUMPER,
  front: [
    '.KKYLYYYYLYKK.',
    'KYYYLYYYYLYYYK',
    'KYYLLLLLLLLYYK',
    'KYYLLLGGLLLYYK',
    'KSSLLLLLLLLSSK',
    'KSSLLLLLLLLSSK',
  ],
  back: [
    '.KKYLYYYYLYKK.',
    'KYYYYLYYLYYYYK',
    'KYYYYYLLYYYYYK',
    'KYYYLLLLLLYYYK',
    'KSSLLLLLLLLSSK',
    'KSSLLLLLLLLSSK',
  ],
  side: [
    '..KKYYYYYYYK..',
    '...KYYyyyYLK..',
    '...KYYyyyLLK..',
    '...KLYyyyLLK..',
    '...KLLyyyLLK..',
    '...KLLSSSLLK..',
  ],
  sideLegs: { ...SIDE_TROUSERS, left: ['..KLLLLLLLLLK.', ...SIDE_TROUSERS.left.slice(1)], right: ['..KLLLLLLLLLK.', ...SIDE_TROUSERS.right.slice(1)] },
}

/** A waistcoat, or a bright vest with a band round it, over a shirt. */
export const WAISTCOAT: Body = {
  ...JUMPER,
  front: [
    '.KKAAYYYYAAKK.',
    'KYYAAAYYAAAYYK',
    'KYYAAAAAAAAYYK',
    'KYYGGGGGGGGYYK',
    'KSSAAAAAAAASSK',
    'KSSaaaaaaaaSSK',
  ],
  back: [
    '.KKAAAAAAAAKK.',
    'KYYAAAAAAAAYYK',
    'KYYAAAAAAAAYYK',
    'KYYGGGGGGGGYYK',
    'KSSAAAAAAAASSK',
    'KSSaaaaaaaaSSK',
  ],
  side: [
    '..KKAAAAAAAK..',
    '...KAAyyyAAK..',
    '...KAAyyyAAK..',
    '...KGGyyyGGK..',
    '...KAAyyyAAK..',
    '...KaaSSSaaK..',
  ],
}
