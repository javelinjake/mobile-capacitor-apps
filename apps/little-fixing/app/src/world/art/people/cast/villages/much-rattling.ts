import type { VillagePerson } from '@ld/little-fixing-core'
import type { Figure } from '../../draw'
import { LONG_APRON, LONG_COAT } from '../../bodies/long'
import { CHILD } from '../../bodies/small'
import { INK } from '../../draw'
import { FAIR, TAN } from '../../heads'

/** Much Rattling. */

/** Hair tied up in a spotted scarf, with a knot in it that has never once shaken loose. */
const hilda: Figure = {
  head: {
    down: [
      '...KKK..KKK...',
      '...KTTKKTTK...',
      '..KKTTwTTTKK..',
      '.KTTwTTTTwTTK.',
      'KTTTTTwTTTTTTK',
      'KTwTTTTTTwTTTK',
      'KttttttttttttK',
      'KHhSSSSSSSShHK',
      'KHSSESSSSESSHK',
      'KHSSESSSSESSHK',
      'KhHPSSSSSSPHhK',
      'KHhsSSSSSSshHK',
      '.KHSSSSSSSSHK.',
    ],
    up: [
      '...KKK..KKK...',
      '...KTTKKTTK...',
      '..KKTTTTTTKK..',
      '.KTTwTTTTwTTK.',
      'KTTTTTwTTTTTTK',
      'KTwTTTTTTwTTTK',
      'KTTTTTTTTTTTTK',
      'KHTTTTwTTTTTHK',
      'KhHTTTTTTTTHhK',
      'KHhHTTTTTTHhHK',
      'KhHhHTTTTHhHhK',
      'KHhHhHTTHhHhHK',
      '.KHhHhHHhHhHK.',
    ],
    right: [
      '......KKK.KKK.',
      '......KTTKTTK.',
      '..KKKKKTTTTKK.',
      '.KTTwTTTTwTTTK',
      'KTTTTTwTTTTTTK',
      'KTwTTTTTTwTTTK',
      'KttttttttttttK',
      'KHhHhHSSSSSSSK',
      'KhHhHSSSSSESSK',
      'KHhHhHSSSSESSK',
      'KhHhHhSSSPSSSK',
      'KHhHhHsSSSSSSK',
      '.KHhHhHSSSSSK.',
    ],
  },
  body: LONG_APRON,
  colours: { ...INK, ...FAIR, T: '#D8463C', t: '#A8322F', w: '#FFF3DC', H: '#D9B98A', h: '#F0DBB4', Y: '#4F8FCB', y: '#33669B', A: '#FFF3DC', a: '#D8C9AC', L: '#5A5280', F: '#7E2B30' },
}

/** Nothing on top, white over the ears, round glasses, and the brown coat his dad wound the clock in. */
const cyril: Figure = {
  head: {
    down: [
      '...KKKKKKKK...',
      '..KSSSSSSSSK..',
      '.KSSwwSSSSSSK.',
      '.KSSSSSSSSSSK.',
      'KHSSSSSSSSSSHK',
      'KHHSSSSSSSSHHK',
      'KHSGGGSSGGGSHK',
      'KHSGEGGGGEGSHK',
      'KHSGGGSSGGGSHK',
      'KHHPSSSSSSPHHK',
      '.KHHSSSSSSHHK.',
    ],
    up: [
      '...KKKKKKKK...',
      '..KSSSSSSSSK..',
      '.KSSwwSSSSSSK.',
      '.KSSSSSSSSSSK.',
      'KHSSSSSSSSSSHK',
      ...Array.from({ length: 5 }, () => 'KHHHHHHHHHHHHK'),
      '.KHHHHHHHHHHK.',
    ],
    right: [
      '...KKKKKKKK...',
      '..KSSSSSSSSK..',
      '.KSSwwSSSSSSK.',
      '.KSSSSSSSSSSK.',
      'KHHSSSSSSSSSSK',
      'KHHHHSSSSSSSSK',
      'KHHHHSSSSGGGSK',
      'KHHHSGGGGGEGSK',
      'KHHHHSSSSGGGSK',
      'KHHHHsSSPSSSSK',
      '.KHHHHSSSSSSK.',
    ],
  },
  body: LONG_COAT,
  colours: { ...INK, S: '#7A4B33', s: '#573322', P: '#94523C', w: '#A9724F', H: '#EDEAEE', G: '#F2C14E', Y: '#A97B4F', y: '#7E5735', F: '#3A2D28' },
}

/** Nine, in two bunches and her good wellingtons. She has a drum, and she is not afraid to use it. */
const bea: Figure = {
  head: {
    down: [
      '...KKKKKKKK...',
      '..KHHHhhHHHK..',
      '.KHHHHhHHHHHK.',
      'KKHHHHHHHHHHKK',
      'KRKHSSSSSSHKRK',
      'KHKSESSSSESKHK',
      'KHKSESSSSESKHK',
      'KHKPSSSSSSPKHK',
      'KHKsSSSSSSsKHK',
      '.K.KSSSSSSK.K.',
    ],
    up: [
      '...KKKKKKKK...',
      '..KHHHhhHHHK..',
      '.KHHHHhHHHHHK.',
      'KKHHHHHHHHHHKK',
      'KRKHHHHHHHHKRK',
      ...Array.from({ length: 4 }, () => 'KHKHHHHHHHHKHK'),
      '.K.KHHHHHHK.K.',
    ],
    right: [
      '...KKKKKKKK...',
      '..KHHHhhHHHK..',
      '.KHHHHhHHHHHK.',
      '.KHHHHHHHHHHK.',
      'KKRKHHSSSSSSK.',
      'KHHKHHSSSESSK.',
      'KHHKHHSSSESSK.',
      'KHHKHSSSPSSSK.',
      'KHHKHsSSSSSSK.',
      '.KK.KHSSSSSK..',
    ],
  },
  body: CHILD,
  colours: { ...INK, ...TAN, H: '#33202E', h: '#6B4458', R: '#F2B53A', Y: '#8E5BB0', y: '#6A3F8A', G: '#F2B53A', L: '#4F8FCB', F: '#D8463C' },
}

export const muchRattling = { Hilda: hilda, Cyril: cyril, Bea: bea } satisfies Partial<Record<VillagePerson, Figure>>
