import { INK } from '@/world/art/icons/ink'
import { box, picture, PLUM } from '@/world/art/paint'

/** What a thing on the bench is made of: its lit side, its face, its shaded side and its darkest edge. */
export type Stuff = readonly [lit: string, face: string, shade: string, edge: string]

const stuff = (letters: string) => [...letters].map(letter => INK[letter]!) as unknown as Stuff

export const STUFF = {
  steel: stuff('CcvD'),
  brass: stuff('AYyh'),
  wood: stuff('iZzm'),
  rubber: stuff('DdeN'),
  glass: stuff('ISsB'),
  red: stuff('PRrm'),
  ivory: stuff('WEwf'),
  leaf: stuff('LGgt'),
  blue: stuff('QuUq'),
  night: stuff('Dbqn'),
} as const

/** Down a hole. */
export const DEEP = INK.n!
export const GLINT = INK.W!

/** The colour of one pixel, or null where there is nothing. */
export type Tone = (x: number, y: number) => string | null

export interface Drawing {
  picture: HTMLCanvasElement
  /** The column of it that the first jaw touches. */
  before: number
}

/**
 * Something to measure. `span` is the pixels between the two places the jaws touch, and `tall` the most it can be from
 * top to bottom. Its own outline is what they touch, so both jaws and the thing share it.
 */
export type Shape = (span: number, tall: number) => Drawing

/** Paints a shape one pixel at a time, with a plum outline round it. */
export function carve(width: number, height: number, tone: Tone, before = 0): Drawing {
  const rows = Array.from({ length: height }, (_row, y) => Array.from({ length: width }, (_pixel, x) => tone(x, y)))
  const isPainted = (x: number, y: number) => (rows[y]?.[x] ?? null) !== null
  return {
    before,
    picture: picture(width + 2, height + 2, (brush) => {
      for (let y = -1; y <= height; y++) {
        for (let x = -1; x <= width; x++) {
          const colour = rows[y]?.[x] ?? null
          if (colour !== null)
            box(brush, colour, x + 1, y + 1, 1, 1)
          else if (isPainted(x - 1, y) || isPainted(x + 1, y) || isPainted(x, y - 1) || isPainted(x, y + 1))
            box(brush, PLUM, x + 1, y + 1, 1, 1)
        }
      }
    }),
  }
}

/** The same shape in one soft dark colour, to lie on the mat under it. */
export function shadowOf(source: HTMLCanvasElement): HTMLCanvasElement {
  return picture(source.width, source.height, (brush) => {
    brush.drawImage(source, 0, 0)
    brush.globalCompositeOperation = 'source-in'
    box(brush, PLUM, 0, 0, source.width, source.height)
  })
}
