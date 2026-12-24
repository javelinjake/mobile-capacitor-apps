import type { DogId } from '@ld/thatll-do-core'

/**
 * Colours the canvas and the small pictures are painted with, and the status bar's. They are hex strings, not tokens,
 * because neither can read one. Everything else on a screen uses the tokens in assets/base.css.
 */

/** Dark words on the far field, the same as the top of every screen. */
export const STATUS_BAR_COLOR = '#7CC568'

export const PAINT = {
  grass: '#5BAA4E',
  stripe: '#66B658',
  /** Through the gate, where it is safe. */
  farField: '#7CC568',
  shadow: '#3C8A38',
  /** Past the hedges at the sides, on a screen wider than the field. */
  outside: '#4E9E45',
  stones: ['#B9B4A6', '#A6A193', '#CBC6B8'],
  post: '#7A4A22',
  rail: '#9C6433',
  plank: '#B57A45',
  bush: '#2F7A2B',
  bushTop: '#3F9438',
  water: '#4FA3C7',
  ripple: '#8CCBE2',
  road: '#6B7078',
  roadLine: '#E9E6DC',
  verge: '#4E9E45',
  car: '#C8402F',
  carRoof: '#E4604E',
  glass: '#22303A',
  lamp: '#FFE9A8',
  ring: 'rgb(255 255 255 / 0.8)',
  dusk: '#141E5A',
  night: '#2B4A5E',
  nightHill: '#3A6478',
  moon: '#FFF3C4',
} as const

/** Wool, its thin edge, and the face. The edge is what stops 300 white sheep being one white blob. */
export const WOOL = {
  ewe: '#FFFFFF',
  lamb: '#FFF3C4',
  ram: '#E4DCCB',
  edge: '#A3BC93',
  outline: '#123A12',
  face: '#22242A',
  horn: '#E9C46A',
} as const

export interface Coat { body: string, light: string, ears: string }

export const COATS: Record<DogId, Coat> = {
  bess: { body: '#22242A', light: '#FFFFFF', ears: '#22242A' },
  rusty: { body: '#9C4A1E', light: '#D98A4E', ears: '#7A3512' },
  mist: { body: '#7C8894', light: '#FFFFFF', ears: '#4A5560' },
  biscuit: { body: '#E0A33C', light: '#F6D08A', ears: '#C4842A' },
  mop: { body: '#B9BEC4', light: '#FFFFFF', ears: '#8C939B' },
  midnight: { body: '#2B2F6B', light: '#8FA0FF', ears: '#1C1F4D' },
}
