import type { BreakId } from '@ld/little-fixing-core'
import type { Goes, Rows } from './breaking'
import { box, picture } from '../paint'
import { breaking, FALLS } from './breaking'

export { FALLS } from './breaking'

/**
 * What each kind of break looks like. The same coral bar every time, so the only thing that is different is what went wrong
 * with it. How to read the letters is in `ink.ts`.
 */
export const BREAK_ICONS: Record<`break-${BreakId}`, readonly string[]> = {
  // Its square end has gone round, and shines where it was rubbed.
  'break-worn': [
    '..........W.',
    '.........WHW',
    '..........W.',
    'PPPPPPPP....',
    'PRRRRRRRPP..',
    'PRRRRRRRWRR.',
    'PRRRRRRRRWRr',
    'PRRRRRRRRWRr',
    'PRRRRRRRRRr.',
    'rrrrrrrrrr..',
    '............',
    '............',
  ],
  // In two, with crumbs. The halves would still fit.
  'break-snapped': [
    '........PPPP',
    '.....W.PRRRr',
    '......WRRRRr',
    'PPPP...WRRRr',
    'PRRRW.WRRRRr',
    'PRRW...rrrr.',
    'PRRRW.......',
    'PRRW........',
    'rrrr.W......',
    '......R.....',
    '...R........',
    '............',
  ],
  // Sagged, with a drip going into a puddle.
  'break-melted': [
    '............',
    'PPPPP.......',
    'PRRRRPP.....',
    'PRRRRRRPP...',
    'PRRRRRRRRP..',
    'rrrRRWRRRRP.',
    '...rrRWRRRr.',
    '.....rRRRRr.',
    '......rrRr..',
    '........R...',
    '......PPRPP.',
    '.....rrrrrrr',
  ],
  // A corner gone, and dots where it was.
  'break-missing': [
    '............',
    '............',
    'PPPPPP.W.W.W',
    'PRRRRr......',
    'PRRRRr.....W',
    'PRRRRr......',
    'PRRRRPPPPPPP',
    'PRRRRRRRRRRr',
    'PRRRRRRRRRRr',
    'rrrrrrrrrrrr',
    '............',
    '............',
  ],
}

/** Where it broke: that many pixels in from its left, or from its top, and which end of it went. */
export interface BrokenAt {
  at: number
  goes: Goes
}

/**
 * The same picture facing another way: over its own diagonal, or left to right, or both. Every break is drawn going right,
 * and one going left is that one in a mirror, so that whatever sags still sags downwards.
 */
function facing(source: HTMLCanvasElement, goes: BrokenAt['goes']): HTMLCanvasElement {
  const isUpright = goes === 'up' || goes === 'down'
  const [width, height] = isUpright ? [source.height, source.width] : [source.width, source.height]
  return picture(width, height, (brush) => {
    if (goes === 'left' || goes === 'up')
      brush.transform(-1, 0, 0, 1, width, 0)
    if (isUpright)
      brush.transform(0, 1, 1, 0, 0, 0)
    brush.drawImage(source, 0, 0)
  })
}

/** And back the way it was. */
function facingBack(source: HTMLCanvasElement, goes: BrokenAt['goes']): HTMLCanvasElement {
  // Over the diagonal and then in the mirror is not the same as the other way round, so going up has its own.
  if (goes !== 'up')
    return facing(source, goes)
  return picture(source.height, source.width, (brush) => {
    brush.transform(0, -1, 1, 0, 0, source.width)
    brush.drawImage(source, 0, 0)
  })
}

/** A picture as rows of colours, for `breaking` to work on. All clear where there is no canvas to ask. */
function rowsOf(source: HTMLCanvasElement): Rows {
  const { width, height } = source
  const pixels = source.getContext('2d')?.getImageData(0, 0, width, height).data
  const letters = (at: number) => pixels![at]!.toString(16).padStart(2, '0')
  return Array.from({ length: height }, (_row, y) => Array.from({ length: width }, (_pixel, x) => {
    const at = (y * width + x) * 4
    return pixels && pixels[at + 3]! > 127 ? `#${letters(at)}${letters(at + 1)}${letters(at + 2)}`.toUpperCase() : null
  }))
}

/** How far along the break is, once the picture faces the way it is drawn. */
function alongTo({ width, height }: HTMLCanvasElement, { at, goes }: BrokenAt): number {
  return goes === 'left' ? width - at : goes === 'up' ? height - at : at
}

/**
 * Any picture of a thing, with one end of it broken: give it the whole thing, how it went, and where. What comes back is
 * `FALLS` bigger all round, so draw it that much further up and to the left.
 */
export function broken(whole: HTMLCanvasElement, how: BreakId, where: BrokenAt): HTMLCanvasElement {
  const { goes } = where
  const ready = facing(whole, goes)
  const rows = breaking(rowsOf(ready), how, alongTo(whole, where), goes)
  const done = picture(ready.width + FALLS * 2, ready.height + FALLS * 2, brush => rows.forEach((row, y) => row.forEach((colour, x) => {
    if (colour)
      box(brush, colour, x, y, 1, 1)
  })))
  return facingBack(done, goes)
}
