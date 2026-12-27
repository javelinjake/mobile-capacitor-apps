import type { Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { box, CORAL, picture, PLUM, stamp, TEAL, YELLOW } from '../../paint'

/** Paper hats: yours, which are plastic, in six colours, and Kit’s, which were round some chips. */

export type HatSort = 'printed' | 'chips'
const CROWN = [
  '..K...KK...K..',
  '.KLK.KLLK.KLK.',
  '.KLMKLMMLKLMK.',
  '.KLMMMMMMMMMK.',
  '.KLMMMMMMMMDK.',
  '..KDDDDDDDDK..',
]
export const HAT = { width: CROWN[0]!.length, height: CROWN.length }

const COLOURS = [
  { L: '#F78E7C', M: CORAL, D: '#B8443A' },
  { L: '#6FD0BE', M: TEAL, D: '#177A74' },
  { L: '#FFE08A', M: YELLOW, D: '#C98622' },
  { L: '#C9B6F0', M: '#8B6FC8', D: '#5E4A96' },
  { L: '#A5DE8C', M: '#58B07A', D: '#2B7A58' },
  { L: '#FBC9DB', M: '#E77BA4', D: '#B0517C' },
] as const
const CHIP_PAPER = { L: '#FFFDF4', M: '#EFE3C6', D: '#CDBB95' }

/** `index` is whose it is, by where they come in a list, so that nobody is next to somebody in the same one. */
export function drawHat(brush: Brush, sort: HatSort, index: number, x: number, y: number) {
  stamp(brush, CROWN, { K: PLUM, ...(sort === 'chips' ? CHIP_PAPER : COLOURS[index % COLOURS.length]!) }, x, y)
  if (sort === 'printed')
    return
  // The news, upside down, and where the vinegar was.
  for (const [across, down, wide] of [[3, 3, 3], [7, 3, 3], [4, 4, 2], [8, 4, 2]] as const)
    box(brush, '#9A8F9C', x + across, y + down, wide, 1)
  box(brush, '#D9BE84', x + 3 + index * 5 % 7, y + 4, 2, 1)
}

export const paintHat = (sort: HatSort, index: number) => picture(HAT.width, HAT.height, brush => drawHat(brush, sort, index, 0, 0))

/** How far down somebody’s picture the bottom of a hat goes. Only one of them is that short. */
export const browOf = (who: Who) => who === 'Wren' ? 9 : 5
