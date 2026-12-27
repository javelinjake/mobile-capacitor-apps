import type { Figure } from '../draw'
import { LONG_COAT, SKIRT } from '../bodies/long'
import { JUMPER, WAISTCOAT } from '../bodies/plain'
import { INK } from '../draw'
import { BROWN, FAIR, ROUND_BACK, ROUND_FRONT, ROUND_SIDE, TAN } from '../heads'

/** People who only ever stop at your stall. They are not in the crowd on the pier, so the crowd is as it always was. */

/** The hat is as wide as a person can be. It would be wider if there were room. */
const HAT = [
  '....KKKKKK....',
  '...KTTTTTTK...',
  '...KTTTTTTK...',
  '..KttttttttK..',
  'KKKTTTTTTTTKKK',
  'KTTTTTTTTTTTTK',
  'KKKKKKKKKKKKKK',
]
const ROUND = { down: ROUND_FRONT, up: ROUND_BACK, right: ROUND_SIDE }

const bigHat: Figure = {
  head: { down: [...HAT, ...ROUND_FRONT.slice(6)], up: [...HAT, ...ROUND_BACK.slice(6)], right: [...HAT, ...ROUND_SIDE.slice(6)] },
  body: LONG_COAT,
  colours: { ...INK, ...TAN, T: '#F6C94C', t: '#C8456B', H: '#5A3A2E', h: '#7A5240', Y: '#C8456B', y: '#93304F', G: '#FFF3DC', F: '#4A2A3A' },
}

const flask: Figure = {
  head: ROUND,
  body: JUMPER,
  colours: { ...INK, ...FAIR, H: '#C9C6D2', h: '#EDEEF4', Y: '#4C7F6A', y: '#35604F', L: '#7A5B45', F: '#33263F' },
}

const missedIt: Figure = {
  head: ROUND,
  body: WAISTCOAT,
  colours: { ...INK, ...BROWN, H: '#2A2130', h: '#51435E', Y: '#E9E4D4', y: '#C9C1AC', A: '#44618F', a: '#2F4870', G: '#F6C94C', L: '#3A4058', F: '#2A2A36' },
}

const missedItAsWell: Figure = {
  head: ROUND,
  body: SKIRT,
  colours: { ...INK, ...FAIR, H: '#A8482F', h: '#CF6B47', Y: '#5E6FA8', y: '#465488', L: '#3E4A78', F: '#33263F' },
}

export const atTheStall: Record<string, Figure> = {
  'A woman in a big hat': bigHat,
  'A man with a flask': flask,
  'A man who has missed his train': missedIt,
  'A woman who has missed the same train': missedItAsWell,
}
