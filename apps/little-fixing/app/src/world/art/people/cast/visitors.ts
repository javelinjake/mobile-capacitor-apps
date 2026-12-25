import type { Figure } from '../draw'
import { LONG_COAT, SKIRT } from '../bodies/long'
import { JUMPER, OVERALLS, WAISTCOAT } from '../bodies/plain'
import { INK } from '../draw'
import { BROWN, CAP_BACK, CAP_FRONT, CAP_SIDE, FAIR, ROUND_BACK, ROUND_FRONT, ROUND_SIDE, TAN, withRows } from '../heads'

/** Nobody in particular. They fill the pier on a Saturday and the platform once there is a train. */

const ROUND = { down: ROUND_FRONT, up: ROUND_BACK, right: ROUND_SIDE }
const CROPPED = {
  down: withRows(ROUND_FRONT, { 7: 'KSSSESSSSESSSK', 8: 'KSSPSSSSSSPSSK', 9: 'KSsSSSSSSSSsSK', 10: '.KSSSSSSSSSSK.' }),
  up: withRows(ROUND_BACK, { 9: 'KSSHHHHHHHHSSK', 10: '.KSSSSSSSSSSK.' }),
  right: withRows(ROUND_SIDE, { 7: 'KHHHHSSSSSESSK', 8: 'KHHSSSSSSPSSSK', 9: 'KSSSSSsSSSSSSK', 10: '.KSSSSSSSSSSK.' }),
}

const cagoule: Figure = {
  head: CROPPED,
  over: { down: ['.KYYyyyyyyYYK.', '......GG......', '......GG......', '......GG......'], up: ['.KYyyyyyyyyYK.'], right: ['..KyyyyyyyGK..', '..........G...', '..........G...', '..........G...'] },
  body: JUMPER,
  colours: { ...INK, ...FAIR, H: '#6B4A35', h: '#8F6A4C', G: '#FFF3DC', Y: '#EE7F3B', y: '#B95A24', L: '#5B6478', F: '#4A3A30' },
}

const sundress: Figure = {
  head: {
    down: withRows(ROUND_FRONT, { 4: 'KHHHSSSSSSHHHK', 10: 'KHHSSSSSSSSHHK' }),
    up: withRows(ROUND_BACK, { 10: 'KHHHHHHHHHHHHK' }),
    right: withRows(ROUND_SIDE, { 10: 'KHHHHHHSSSSSK.' }),
  },
  body: SKIRT,
  colours: { ...INK, S: '#6F452F', s: '#51311E', P: '#8A4A39', H: '#33222A', h: '#5C4048', Y: '#FFF3DC', y: '#D8C9AC', L: '#5FB36A', F: '#A8643C' },
}

const vest: Figure = {
  head: { down: CAP_FRONT, up: CAP_BACK, right: CAP_SIDE },
  body: WAISTCOAT,
  colours: { ...INK, ...TAN, T: '#FFF3DC', t: '#CDBF9A', H: '#2C2233', Y: '#6E7A93', y: '#56617A', A: '#D9E84A', a: '#A9B72F', G: '#EDEEF4', L: '#3E4657', F: '#2A2A36' },
}

const waistcoat: Figure = {
  head: ROUND,
  body: WAISTCOAT,
  colours: { ...INK, ...FAIR, H: '#9B97A6', h: '#C9C6D2', Y: '#FFF8EA', y: '#D9CDBB', A: '#8A5A3C', a: '#6B4229', G: '#8A5A3C', L: '#4A4152', F: '#33263F' },
}

const dungarees: Figure = {
  head: ROUND,
  body: OVERALLS,
  colours: { ...INK, S: '#F4BC94', s: '#D99169', P: '#E98A74', H: '#F0C868', h: '#FBE6A6', Y: '#E98AA8', y: '#BF5F80', L: '#3E8E8A', G: '#FFF3DC', F: '#FFF3DC' },
}

const overcoat: Figure = {
  head: ROUND,
  body: LONG_COAT,
  colours: { ...INK, ...BROWN, H: '#231A2B', h: '#4A3D5B', Y: '#A998D8', y: '#7D6BB0', G: '#7D6BB0', F: '#5A3A4A' },
}

export const visitors: Figure[] = [cagoule, sundress, vest, waistcoat, dungarees, overcoat]
