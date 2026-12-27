import { CORAL, picture, PLUM, stamp, TEAL } from '../../paint'

/** A pancake from every side it turns over on, and the pan it is meant to land in. */

const BATTER = { K: PLUM, L: '#FFE3A0', Y: '#F2C15E', O: '#CF8B36' }

const ROWS = {
  'flat': [
    '.KKKKKKKKK.',
    'KLLLYYYYYYK',
    'KOYYYYYYOOK',
    '.KKKKKKKKK.',
  ],
  'rising': [
    '......KKK.',
    '....KKLYK.',
    '...KLYYOK.',
    '..KLYYOK..',
    '.KLYYOK...',
    '.KYYOK....',
    '.KOKK.....',
    '..K.......',
  ],
  'edge': [
    '.KK.',
    'KLYK',
    'KLYK',
    'KYYK',
    'KYOK',
    'KYOK',
    'KYOK',
    'KOOK',
    'KOOK',
    '.KK.',
  ],
  'falling': [
    '.KKK......',
    '.KLYKK....',
    '.KYYYLK...',
    '..KOYYYK..',
    '...KOYYLK.',
    '....KOYYK.',
    '.....KKOK.',
    '.......K..',
  ],
  // From above, on whatever it has come down on.
  'on-top': [
    '..KKKKKKKK..',
    '.KLLLLYYYYK.',
    'KLLYYYYYYYOK',
    'KLYYYOYYYYOK',
    'KYYYYYYYYOOK',
    '.KYYYYYYOOK.',
    '.KOKYYOKOK..',
    '..K.KOK.K...',
  ],
  // Over a line, like a sock.
  'hung': [
    'KKKKKKKKKK',
    'KLLYYYYYOK',
    'KLYYYYYYOK',
    'KYYYYOYYOK',
    'KYYYYYYYOK',
    'KYYYYYYOOK',
    'KOYYYYYOK.',
    '.KOYYYOK..',
    '..KKKKK...',
  ],
} as const

export type PancakeLook = keyof typeof ROWS

/** The order it goes round in. */
const TURNING: readonly PancakeLook[] = ['flat', 'rising', 'edge', 'falling']

export const paintPancake = (look: PancakeLook) => picture(ROWS[look][0].length, ROWS[look].length, brush => stamp(brush, ROWS[look], BATTER))
export const pancakeSize = (look: PancakeLook) => ({ width: ROWS[look][0].length, height: ROWS[look].length })

/** Which way up it is, a part of the way through its flight: flat as it goes, flat as it lands, and over twice for a high one. */
export const turned = (along: number, times: number): PancakeLook => TURNING[Math.floor(Math.max(0, Math.min(0.999, along)) * times * TURNING.length) % TURNING.length]!

export type Grip = 'thick' | 'thin' | 'plain'

const GRIPS: Record<Grip, { colours: Record<string, string>, rows: string[] }> = {
  thick: { colours: { G: CORAL, g: '#FF9A86' }, rows: ['.KKKKKK......', 'KggggGGK.....', 'KGGGGGGK.....', '.KKKKKK......'] },
  thin: { colours: { G: TEAL, g: '#6FD0C6' }, rows: ['.............', 'KKKKKKKK.....', 'KggGGGGK.....', '.KKKKKK......'] },
  plain: { colours: { G: '#8A6A4A', g: '#B08C64' }, rows: ['.............', '.KKKKKKK.....', '.KggGGGK.....', '..KKKKK......'] },
}

const DISH = [
  '......K..........K',
  '......KKKKKKKKKKKK',
  '......KIiIIIIIIIK.',
  '.......KKKKKKKKK..',
]

/** A pan from the side, held out to the right. 18 by 4. What is in it lies on its top row, from 6 across. */
export const PAN = { width: 18, height: 4, middle: 12 }
export function paintPan(grip: Grip) {
  return picture(PAN.width, PAN.height, (brush) => {
    stamp(brush, DISH, { K: PLUM, I: '#5B5470', i: '#9A93B0' })
    stamp(brush, GRIPS[grip].rows, { K: PLUM, ...GRIPS[grip].colours })
  })
}
