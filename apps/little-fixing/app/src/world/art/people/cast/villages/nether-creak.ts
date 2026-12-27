import type { VillagePerson } from '@ld/little-fixing-core'
import type { Figure } from '../../draw'
import { CARDIGAN, LONG_APRON } from '../../bodies/long'
import { BRAIDED } from '../../bodies/plain'
import { INK } from '../../draw'
import { BROWN, FAIR, TAN } from '../../heads'

/** Nether Creak. */

/** A great deal of hair, pinned up, and nobody can say how much of the white is flour. A pencil through it, for the letters. */
const perpetua: Figure = {
  head: {
    down: [
      '.....KKKK.....',
      '....KHhhHK.YK.',
      '....KHHHHKYK..',
      '..KKKHHHHKKK..',
      '.KHHhhhhHHHHK.',
      'KHHhhHHHHHHHHK',
      'KHHHHHHHHHHHHK',
      'KHHSSSSSSSSHHK',
      'KHSSESSSSESSHK',
      'KHSSESSSSESSHK',
      'KHSPSSSSSSPSHK',
      '.KSsSSSSSSsSK.',
      '..KSSSSSSSSK..',
    ],
    up: [
      '.....KKKK.....',
      '.KY.KHhhHK....',
      '..KYKHHHHK....',
      '..KKKHHHHKKK..',
      '.KHHhhhhHHHHK.',
      'KHHhhHHHHHHHHK',
      ...Array.from({ length: 5 }, () => 'KHHHHHHHHHHHHK'),
      '.KHHHHHHHHHHK.',
      '..KHHHHHHHHK..',
    ],
    right: [
      '..KKKK........',
      '.KHhhHKYK.....',
      '.KHHHHYK......',
      '.KHHHHKKKKK...',
      '.KKHhhhhHHHK..',
      'KHHhhHHHHHHHK.',
      'KHHHHHHHHHHHK.',
      'KHHHHHSSSSSSK.',
      'KHHHHSSSSESSK.',
      'KHHHHSSSSESSK.',
      'KHHHHSSSPSSSK.',
      '.KHHsSSSSSSSK.',
      '..KKSSSSSSSK..',
    ],
  },
  body: LONG_APRON,
  colours: { ...INK, ...BROWN, H: '#E4DCE8', h: '#FFFFFF', Y: '#E09A3A', y: '#B0702A', A: '#FFFDF4', a: '#DDD2C0', L: '#7A4A33', F: '#5B3426' },
}

/** A cap that says FERRY, in case it was not clear, and a ginger beard you could moor something to. */
const osk: Figure = {
  head: {
    down: [
      '...KKKKKKKK...',
      '..KTTTTTTTTK..',
      '.KTTTTTTTTTTK.',
      'KTTTTTTTTTTTTK',
      'KTttttYYttttTK',
      '.KKKKKKKKKKKK.',
      'KHSSESSSSESSHK',
      'KHSSESSSSESSHK',
      'KHHPSSSSSSPHHK',
      'KHHHHHssHHHHHK',
      '.KHHhHHHHhHHK.',
      '..KHHHhhHHHK..',
    ],
    up: [
      '...KKKKKKKK...',
      '..KTTTTTTTTK..',
      '.KTTTTTTTTTTK.',
      'KTTTTTTTTTTTTK',
      'KTttttttttttTK',
      'KKKKKKKKKKKKKK',
      ...Array.from({ length: 4 }, () => 'KHHHHHHHHHHHHK'),
      '.KHHHHHHHHHHK.',
      '..KSSSSSSSSK..',
    ],
    right: [
      '..KKKKKKKK....',
      '.KTTTTTTTTK...',
      'KTTTTTTTTTTK..',
      'KTTTTTTTTTTK..',
      'KTtttttttYYKK.',
      'KKKKKKKKKKKKKK',
      'KHHHSSSSSESSK.',
      'KHHHSSSSSESSK.',
      'KHHHHSSSPSSSK.',
      'KHHHHHHHsHHHK.',
      '.KHHHHhHHHHHK.',
      '..KKHHHhHHHK..',
    ],
  },
  body: BRAIDED,
  colours: { ...INK, ...FAIR, H: '#C4622D', h: '#E09A3A', T: '#33456E', t: '#FFF3DC', Y: '#2B9C8F', y: '#1E7470', G: '#FFF3DC', B: '#FFF3DC', L: '#33456E', l: '#263557', F: '#F2B53A' },
}

/** Purple wool for hair, or near enough: it has been in the same basket. Big round glasses, and a cardigan of everything that was left. */
const jory: Figure = {
  head: {
    down: [
      '..KKK.KKK.KK..',
      '.KHHhKHhHKHHK.',
      'KHhHHHHHhHHhHK',
      'KHHHhHHHHHHHHK',
      'KHhHHHhHHHhHHK',
      'KHHSSSSSSSSHHK',
      'KhHGGGSSGGGHhK',
      'KHHGEGGGGEGHHK',
      'KHhGGGSSGGGhHK',
      'KHHPSSSSSSPHHK',
      '.KHsSSSSSSsHK.',
    ],
    up: [
      '..KKK.KKK.KK..',
      '.KHHhKHhHKHHK.',
      'KHhHHHHHhHHhHK',
      'KHHHhHHHHHHHHK',
      'KHhHHHhHHHhHHK',
      'KHHHhHHHHhHHHK',
      'KhHHHHHhHHHHhK',
      'KHHhHHHHHHhHHK',
      'KHHHHHhHHHHHHK',
      'KHhHHHHHHhHHHK',
      '.KHHhHHHHHHHK.',
    ],
    right: [
      '..KKK.KKK.K...',
      '.KHHhKHhHKHK..',
      'KHhHHHHHhHHHK.',
      'KHHHhHHHHHHHK.',
      'KHhHHHhHHHhHK.',
      'KHHHhHHSSSSSK.',
      'KhHHHHHSSGGGK.',
      'KHHhHHGGGGEGK.',
      'KHHHHHHSSGGGK.',
      'KHhHHHsSPSSSK.',
      '.KHHhHSSSSSK..',
    ],
  },
  body: CARDIGAN,
  colours: { ...INK, ...TAN, H: '#8E5BB0', h: '#B98AD6', G: '#F2B53A', Y: '#E8604E', y: '#B23F3A', A: '#FFE09A', a: '#EBCB7A', C: '#48B06E', L: '#4F6FA8', l: '#33456E', F: '#5B3426' },
}

export const netherCreak = { Perpetua: perpetua, Osk: osk, Jory: jory } satisfies Partial<Record<VillagePerson, Figure>>
