import type { Showing } from '@ld/little-fixing-core'
import { INK } from './icons/ink'
import { box, picture, stamp } from './paint'

/**
 * What a job that did not come out right looks like, drawn once and put on whatever it is. A thing in the wrong plastic
 * hangs its head. Everything else gets a small mark beside it: a mallet, a bow of string, a bit that sticks out, an arrow going
 * back the way it came.
 */

/** `quiet` is most of the time, and `loud` is now and then, when it squeaks or rattles. */
export type MarkLook = 'quiet' | 'loud'
export const MARK = { width: 21, height: 17 } as const

/** A mallet, leaning there for the next time it has to come off, and the squeak. */
const MALLET = [
  '..KKKKK...',
  '.KiiZZzK..',
  '.KiZZZzK..',
  '.KZZZzmK..',
  '..KKKKK...',
  '....KK....',
  '....KiK...',
  '.....KZK..',
  '.....KZK..',
  '......KzK.',
  '......KKK.',
]

/** A bow, with the string going off round it either side. */
const STRING = [
  '...KK.....KK...',
  '..KWWK...KWWK..',
  '.KWKKWK.KWKKWK.',
  '.KWK.KWKWK.KWK.',
  '..KWWKEWEKWWK..',
  'KKKKKWEWEWKKKKK',
  'WEWEWEKEKEWEWEW',
  'KKKKKWKKKWKKKKK',
  '...KEK...KEK...',
  '..KWK.....KWK..',
  '..KK.......KK..',
]

/** The bit that should have been drawn one square further in. */
const NUB = [
  '.KKKKKK.',
  'KPPPRRRK',
  'KPRRRRrK',
  'KRRRRrrK',
  '.KKKKKK.',
]

/** An arrow that sets out one way and comes back the other. */
const BACK = [
  '...KK........',
  '..KYK........',
  '.KYYKKKKKK...',
  'KYYYYYYYYYK..',
  '.KYYKKKKYYYK.',
  '..KYK...KYYK.',
  '...KK...KYYK.',
  '..KKKKKKYYYK.',
  '..KYYYYYYYK..',
  '..KKKKKKKK...',
]

/** Little lines in the air, where a noise is coming from. */
const SQUEAK = ['.....W..', '..W..W..', '...W.W..', 'W.......', '.WW...WW']
const RATTLE = ['W......W', '.W....W.', 'W......W', '.W....W.', 'W......W', '.W....W.']

function put(rows: readonly string[], x: number, y: number) {
  return (brush: CanvasRenderingContext2D) => stamp(brush, rows, INK, x, y)
}

function lines(rows: readonly string[], x: number, y: number) {
  return (brush: CanvasRenderingContext2D) => {
    // Dark first and light on top, so they show on a white wall as well as in the dark.
    stamp(brush, rows, { W: INK.K! }, x + 1, y + 1)
    stamp(brush, rows, { W: INK.H! }, x, y)
  }
}

/** Nothing for something that droops: that is how the thing itself is drawn. */
export function paintMark(showing: Exclude<Showing, 'droops'>, look: MarkLook): HTMLCanvasElement {
  return picture(MARK.width, MARK.height, (brush) => {
    const isLoud = look === 'loud'
    switch (showing) {
      case 'too-tight':
        put(MALLET, 11, 6)(brush)
        if (isLoud)
          lines(SQUEAK, 2, 0)(brush)
        break
      case 'too-loose':
        lines(RATTLE, isLoud ? 6 : 7, isLoud ? 4 : 5)(brush)
        break
      case 'snapped':
        put(STRING, 3, 3)(brush)
        break
      case 'sticks-out':
        put(NUB, 13, 2)(brush)
        box(brush, INK.P!, 12, 4, 1, 2)
        break
      case 'backwards':
        put(BACK, 5, 4)(brush)
        break
    }
  })
}

/** How far down its lowest place hangs, in art pixels: enough to see on something the size of a knob, and no more on a tram. */
const HANGS = 3

/** Where a wide thing droops, across the picture from its left edge. */
export interface Droops {
  middle: number
  wide: number
}

/**
 * The same picture, hanging its head: every column slides down a little more than the last, up to the middle of what
 * droops, and back up again. It never reaches below its own feet, so it does not sink into the ground.
 */
export function drooping(source: HTMLCanvasElement, { middle, wide }: Droops): HTMLCanvasElement {
  const { width, height } = source
  return picture(width, height, (brush) => {
    for (let column = 0; column < width; column++) {
      const off = Math.abs(column + 0.5 - middle) / (wide / 2)
      const down = off >= 1 ? 0 : Math.round(HANGS * Math.cos(off * Math.PI / 2) ** 0.8)
      // Squeezed rather than cut off, so the bottom of it stays on the floor.
      brush.drawImage(source, column, 0, 1, height, column, down, 1, height - down)
    }
  })
}
