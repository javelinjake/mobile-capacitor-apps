import { scatter } from '../paint'

/** What your own filament does to whatever you make of it: specks in all of it, and lumps on an unlucky day. */

const CLEAR = '.'
const HOLE = 'o'
const isPainted = (letter: string | undefined) => letter !== undefined && letter !== CLEAR && letter !== HOLE

/** The letters for the specks and for the lumps. They are only in the ink of a thing made of Beach. */
export const BEACH_INK = { 1: '#4FA8A0', 2: '#E8604E', 3: '#FFFFFF', 4: '#8A5A3C', 5: '#B0805A', 6: '#6B4B38' } as const
const SPECKS = ['1', '3', '2', '3'] as const
/** How many letters there are to a row. */
const SIDE = 12

const choose = (letters: readonly string[], x: number, y: number) => letters[Math.floor(scatter(x, y, 262) * letters.length)]!

/** The rows of an icon with a speck here and there. */
export function speckled(rows: readonly string[]): string[] {
  return rows.map((row, y) => [...row].map((letter, x) => isPainted(letter) && letter !== 'K' && scatter(x, y, 261) < 0.13 ? choose(SPECKS, x, y) : letter).join(''))
}

/** Which way out from the middle each lump is, in turns. There are none in a row: porridge does not do rows. */
const WAYS = [0.04, 0.29, 0.46, 0.68, 0.88] as const

/** Where a lump sits: on the edge of the thing, going in from outside until there is some of it. */
function edgeAt(rows: readonly string[], way: number): { x: number, y: number } | null {
  const middle = (SIDE - 1) / 2
  for (let out = SIDE; out >= 0; out--) {
    const [x, y] = [Math.round(middle + Math.cos(way * Math.PI * 2) * out), Math.round(middle + Math.sin(way * Math.PI * 2) * out)]
    if (isPainted(rows[y]?.[x]))
      return { x, y }
  }
  return null
}

/** The same with lumps in it, sticking out of the sides, so that you can tell by the shape of it as well. */
export function lumpy(rows: readonly string[]): string[] {
  const inside = (at: number) => Math.min(SIDE - 2, Math.max(1, at))
  const lumps = WAYS.flatMap(way => edgeAt(rows, way) ?? []).map(({ x, y }) => ({ x: inside(x), y: inside(y) }))
  return speckled(rows).map((row, y) => [...row].map((letter, x) => {
    const lump = lumps.find(at => Math.abs(at.x - x) <= 1 && Math.abs(at.y - y) <= 1)
    if (!lump || (letter === HOLE))
      return letter
    // Lit from the top left, like everything else.
    const down = x - lump.x + y - lump.y
    return down < 0 ? '5' : down === 0 ? '4' : '6'
  }).join(''))
}
