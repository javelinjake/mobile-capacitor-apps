import type { BreakId } from '@ld/little-fixing-core'
import type { Brush } from '../paint'
import { box, picture, PLUM } from '../paint'
import { INK } from './ink'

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

/** Room left all round a thing that is broken, because half of one that snaps falls away from the other half. */
export const FALLS = 8

/** Where it broke: that many pixels in from its left, or from its top, and which end of it went. */
export interface BrokenAt {
  at: number
  goes: 'right' | 'left' | 'up' | 'down'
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

/** Up and down the edge of a break, in pixels. It is never the same twice running. */
const JAGS = [0, 2, 3, 1, 2, 0, 1, 3]
/** The inside of a plastic is paler than the outside of it. */
const RAW = 'rgba(255, 243, 220, 0.85)'
const SHINE = INK.W!

/** Paints only where there is something painted already. */
function onIt(brush: Brush, paint: () => void) {
  brush.globalCompositeOperation = 'source-atop'
  paint()
  brush.globalCompositeOperation = 'source-over'
}

/** One side of a break: everything up to it, or everything past it. The edge is `edge(row)`, raw, with a dark line outside. */
function sideOf(whole: HTMLCanvasElement, edge: (row: number) => number, isPast: boolean): HTMLCanvasElement {
  return picture(whole.width, whole.height, (brush) => {
    for (let row = 0; row < whole.height; row++) {
      const at = edge(row)
      const [from, wide] = isPast ? [at, whole.width - at] : [0, at]
      if (wide <= 0)
        continue
      brush.drawImage(whole, from, row, wide, 1, from, row, wide, 1)
      onIt(brush, () => {
        box(brush, RAW, isPast ? at : at - 3, row, 3, 1)
        box(brush, PLUM, isPast ? at : at - 1, row, 1, 1)
      })
    }
  })
}

/** Paints the whole thing broken from `at` on, going right, with `FALLS` of room all round. `isLying` when it goes across and not up or down. */
type Paint = (brush: Brush, whole: HTMLCanvasElement, at: number, isLying: boolean) => void

/** A star of light, as on anything that has been rubbed smooth. */
function sparkle(brush: Brush, x: number, y: number) {
  box(brush, SHINE, x - 1, y, 3, 1)
  box(brush, SHINE, x, y - 1, 1, 3)
  box(brush, INK.H!, x, y, 1, 1)
}

const HOW: Record<BreakId, Paint> = {
  /** In two, and the end that went has dropped away from the rest. */
  snapped(brush, whole, at) {
    const edge = (row: number) => at + JAGS[row % JAGS.length]!
    brush.drawImage(sideOf(whole, edge, false), FALLS, FALLS)
    brush.drawImage(sideOf(whole, edge, true), FALLS + 5, FALLS + 4)
  },

  /** Lying, each column hangs a little lower than the last, and two of them run. Standing up, it has spread. */
  melted(brush, whole, at, isLying) {
    const { width, height } = whole
    const long = width - at
    const most = Math.min(FALLS - 2, Math.max(3, Math.round(height * 0.4)))
    for (let column = 0; column < width; column++) {
      const along = Math.max(0, column + 1 - at) / long
      const by = Math.round(most * along ** 1.4)
      const isRunning = [0.4, 0.8].some(where => along > 0 && Math.abs(along - where) * long < 1.5)
      const [down, high] = isLying ? [by, height - Math.round(by * 0.3) + (isRunning ? 5 : 0)] : [-Math.floor(by / 2), height + by]
      brush.drawImage(whole, column, 0, 1, height, FALLS + column, FALLS + down, 1, high)
    }
    onIt(brush, () => {
      for (let column = at + 2; column < width - 2; column++) {
        const along = (column - at) / long
        if (along % 0.5 < 0.3)
          box(brush, SHINE, FALLS + column, FALLS + Math.round((isLying ? most * along ** 1.4 : 0) + height * 0.3), 1, 1)
      }
    })
  },

  /** It stops, cleanly, and there are only dots where the rest of it was. */
  missing(brush, whole, at) {
    const gone = picture(whole.width, whole.height, (dots) => {
      dots.drawImage(whole, 0, 0)
      dots.globalCompositeOperation = 'source-in'
      box(dots, SHINE, 0, 0, whole.width, whole.height)
      dots.globalCompositeOperation = 'source-over'
      for (let row = 0; row < whole.height; row++) {
        for (let column = 0; column < whole.width; column++) {
          if (column < at + 1 || (column - at) % 3 !== 2 || row % 3 !== 1)
            dots.clearRect(column, row, 1, 1)
        }
      }
    })
    brush.drawImage(gone, FALLS, FALLS)
    brush.drawImage(sideOf(whole, () => at, false), FALLS, FALLS)
  },

  /** Its end has gone round, a bit shorter than it was, and it shines. */
  worn(brush, whole, at) {
    const { width, height } = whole
    const long = Math.max(2, Math.round((width - at) * 0.8))
    brush.drawImage(whole, 0, 0, at, height, FALLS, FALLS, at, height)
    for (let column = 0; column < long; column++) {
      const along = column / long
      const high = Math.max(3, Math.round(height * (0.25 + 0.75 * Math.sqrt(1 - along ** 2))))
      // The last of it is the last of the whole one, so the dark line round it is still all the way round.
      const from = at + Math.round(column * (width - 1 - at) / (long - 1))
      brush.drawImage(whole, from, 0, 1, height, FALLS + at + column, FALLS + Math.floor((height - high) / 2), 1, high)
    }
    onIt(brush, () => {
      for (let step = 1; step < long - 1; step++)
        box(brush, SHINE, FALLS + at + step, FALLS + Math.round(height * (0.2 + 0.3 * (step / long) ** 2)), 1, 1)
    })
    sparkle(brush, FALLS + at + long, FALLS + Math.round(height * 0.16))
  },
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
  const done = picture(ready.width + FALLS * 2, ready.height + FALLS * 2, brush => HOW[how](brush, ready, alongTo(whole, where), goes === 'left' || goes === 'right'))
  return facingBack(done, goes)
}
