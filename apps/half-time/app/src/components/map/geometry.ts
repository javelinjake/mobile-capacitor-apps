import type { Town } from '@ld/half-time-core'

/** The island, drawn on a board 390 wide and 226 high. */
export const ISLAND = 'M44 40L92 8H172L212 26L268 10L334 34L362 92L364 148L370 186L312 216L214 222L172 200L116 220L56 190L66 142L26 100Z'

/** Every power line. They all meet the six towns and the three things that make power. */
export const LINES = [
  'M78 58L118 98H176L190 132',
  'M176 52L176 98',
  'M270 82L238 58L176 52',
  'M270 82L322 128L262 166L190 132',
  'M96 160L118 98',
  'M190 132L170 176L96 160',
  'M310 58L270 82',
] as const

export interface TownPlace {
  x: number
  y: number
  /** Where its kettle boils. */
  kettle: { x: number, y: number }
  /** Potterby’s name goes on the left, out of the way of the lines. */
  name: { x: number, y: number, anchor: 'middle' | 'end' }
}

const under = (x: number, y: number): TownPlace['name'] => ({ x, y: y + 31, anchor: 'middle' })

export const TOWN_PLACES: Record<Town, TownPlace> = {
  Brewham: { x: 176, y: 52, kettle: { x: 203, y: 34 }, name: under(176, 52) },
  Saucerton: { x: 270, y: 82, kettle: { x: 246, y: 62 }, name: under(270, 82) },
  Potterby: { x: 190, y: 132, kettle: { x: 215, y: 113 }, name: { x: 168, y: 137, anchor: 'end' } },
  Milkwell: { x: 96, y: 160, kettle: { x: 70, y: 142 }, name: under(96, 160) },
  Urnley: { x: 262, y: 166, kettle: { x: 235, y: 152 }, name: under(262, 166) },
  Steeping: { x: 322, y: 128, kettle: { x: 348, y: 108 }, name: under(322, 128) },
}

export const WIND_FARM = { x: 78, y: 58 }
export const GAS_STATION = { x: 170, y: 178 }
export const DAM = { x: 310, y: 58 }
