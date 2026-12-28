import type { Grower, marrowGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { write } from '../../kit/letters'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, PLUM, scatter, TEAL, YELLOW } from '../../paint'

/** A marrow, drawn from its numbers and nothing else, so one that has been helped looks exactly as odd as it measures. */

type Sizes = marrowGame.Sizes

/** Light, middling and dark, and then its stripes. */
type Skin = readonly [light: string, skin: string, dark: string, stripe: string]
const SKINS: Record<Grower, Skin> = {
  'Fitz': ['#8FC46A', '#5B9A3F', '#3B7030', '#C6DE8C'],
  'Pat': ['#7FB55E', '#4C8A3C', '#33632E', '#A9CF7C'],
  'Noor': ['#A8CF7E', '#79AE55', '#55863F', '#E3EFC0'],
  'Bex': ['#E9D98A', '#D6BE58', '#AC943A', '#F6EDBE'],
  'Dov': ['#7FA95A', '#56833C', '#3A5F2C', '#D6D98A'],
  'Wren': ['#94D06C', '#5FAE48', '#3E8236', '#D8F0A4'],
  'Kit': ['#B9CF74', '#8FAA48', '#677F33', '#E5EDB4'],
  'Sunita': ['#A9D79A', '#74B470', '#4E8A53', '#E9F6DA'],
  'Len': ['#69A38A', '#3F7F6B', '#2A5D50', '#A4D2BC'],
  'Mrs Lall': ['#8FBF86', '#5C9560', '#3F6E48', '#E4E8C0'],
}

/** Half as tall as it is, this much of the way along from the stalk. */
function halfAt(through: number, stalk: number, middle: number): number {
  if (through < 0.12)
    return stalk * (0.9 + through * 0.83)
  if (through < 0.5) {
    const up = (through - 0.12) / 0.38
    return stalk + (middle - stalk) * up * up * (3 - 2 * up)
  }
  return through < 0.74 ? middle : middle * Math.sqrt(Math.max(0, 1 - ((through - 0.74) / 0.27) ** 2))
}

/** Lying down with its stalk to the left. `x` is the stalk end, `base` is what it is lying on, and `scale` is pixels to the millimetre. */
export function drawMarrow(brush: Brush, who: Grower, { length, middle, stalk }: Sizes, x: number, base: number, scale: number) {
  const [light, skin, dark, stripe] = SKINS[who]
  const [long, tall] = [Math.max(6, Math.round(length * scale)), Math.max(3, Math.round(middle * scale))]
  const centre = base - tall / 2
  const edge = (column: number) => {
    const half = halfAt((column + 0.5) / long, stalk * scale / 2, tall / 2)
    return [Math.round(centre - half), Math.round(centre + half)] as const
  }
  // The stalk, cut on the slant.
  const thick = Math.max(2, Math.round(stalk * scale * 0.36))
  outlined(brush, '#7F9A4A', x - Math.max(3, Math.round(long * 0.045)), Math.round(centre - thick / 2) - 1, Math.max(5, Math.round(long * 0.07)), thick + 2)
  for (let column = 0; column < long; column++) {
    const [top, foot] = edge(column)
    box(brush, PLUM, x + column, top - 1, 1, foot - top + 2)
  }
  const [first, firstFoot] = edge(0)
  box(brush, PLUM, x - 1, first, 1, firstFoot - first)
  box(brush, PLUM, x + long, Math.round(centre) - 2, 1, 4)
  for (let column = 0; column < long; column++) {
    const [top, foot] = edge(column)
    const deep = foot - top
    for (let y = top; y < foot; y++) {
      const down = (y - top + 0.5) / deep
      const band = (down * 3.4 + 0.3) % 1
      const isBroken = scatter(Math.floor((x + column) / 2), Math.floor(down * 9), 251) < 0.16
      const isStripe = tall > 8 && band < 0.34 && !isBroken && column > 1
      box(brush, down > 0.8 ? dark : isStripe ? (down > 0.6 ? light : stripe) : down < 0.2 ? light : down > 0.6 && scatter(column, y, 252) < 0.3 ? dark : skin, x + column, y, 1, 1)
    }
  }
  if (tall > 16)
    box(brush, 'rgba(255, 255, 255, 0.55)', x + Math.round(long * 0.5), Math.round(centre - tall * 0.36), Math.round(long * 0.14), 2)
}

/** What each of them has done to theirs that nobody could object to. It sits on top, `middle` along, so it is never in the way of the callipers. */
export const DRESSED: Record<Grower, (brush: Brush, x: number, top: number, base: number) => void> = {
  // A small crown.
  'Fitz': (brush, x, top) => {
    for (const [at, tall] of [[0, 6], [4, 8], [8, 6]] as const)
      outlined(brush, YELLOW, x + at, top - tall + 2, 5, tall)
    box(brush, YELLOW, x + 1, top - 2, 11, 2)
    box(brush, CORAL, x + 6, top - 4, 1, 1)
  },
  // It has been stamped, and it was second class.
  'Pat': (brush, x, top) => {
    outlined(brush, CREAM, x, top + 5, 9, 11)
    box(brush, CORAL, x + 2, top + 7, 5, 7)
    box(brush, CREAM, x + 3, top + 8, 3, 3)
  },
  'Noor': (brush, x, top) => {
    outlined(brush, CREAM, x - 2, top + 6, 15, 9)
    for (const y of [8, 10])
      box(brush, '#7C8AA8', x, top + y, 7, 1)
    roundThing(brush, CORAL, x + 7, top + 8, 5, 5)
  },
  // A hat, because it can get cold.
  'Bex': (brush, x, top) => {
    for (let row = 0; row < 8; row++)
      box(brush, row === 7 ? PLUM : row > 4 ? '#F093B4' : TEAL, x + 5 - Math.min(6, row + 1), top - 6 + row, Math.min(6, row + 1) * 2 + 1, 1)
    roundThing(brush, CREAM, x + 3, top - 10, 5, 5)
  },
  'Dov': (brush, x, top) => {
    box(brush, '#E9D9BF', x + 3, top + 1, 1, 6)
    outlined(brush, CREAM, x - 2, top + 6, 12, 9)
    box(brush, CORAL, x + 1, top + 8, 4, 1)
    box(brush, CORAL, x + 1, top + 8, 1, 4)
    box(brush, CORAL, x, top + 12, 6, 1)
  },
  // It is ALL real.
  'Wren': (brush, x, top) => {
    for (const eye of [0, 8]) {
      roundThing(brush, '#FFFFFF', x + eye, top + 4, 7, 7)
      box(brush, PLUM, x + eye + 3, top + 7, 2, 2)
    }
    box(brush, PLUM, x + 3, top + 15, 9, 1)
    box(brush, PLUM, x + 2, top + 14, 1, 1)
    box(brush, PLUM, x + 12, top + 14, 1, 1)
  },
  // A chip fork, with a flag on.
  'Kit': (brush, x, top) => {
    box(brush, PLUM, x + 4, top - 11, 3, 13)
    box(brush, '#EFD3A0', x + 5, top - 10, 1, 12)
    outlined(brush, CORAL, x + 6, top - 11, 10, 7)
    box(brush, CREAM, x + 8, top - 8, 5, 1)
  },
  // A doily.
  'Sunita': (brush, x, top) => {
    for (let hole = 0; hole < 5; hole++)
      roundThing(brush, '#FFFFFF', x - 7 + hole * 5, top + 1, 6, 6)
    box(brush, '#FFFFFF', x - 5, top, 22, 4)
    roundThing(brush, CORAL, x + 3, top - 4, 6, 6)
  },
  // One headlamp. Where it is going is on the card.
  'Len': (brush, x, top) => {
    outlined(brush, TEAL, x - 3, top + 5, 18, 9)
    for (const window of [0, 5, 10])
      box(brush, '#CDE8F2', x - 1 + window, top + 7, 4, 4)
  },
  // Pearls.
  'Mrs Lall': (brush, x, _, base) => {
    for (let pearl = 0; pearl < 6; pearl++)
      roundThing(brush, '#FFFFFF', x - 6 + pearl * 4, base - 9 + Math.round(3 * Math.sin(Math.PI * (pearl + 0.5) / 6)), 5, 5)
  },
}

/** What came off it: 12 by 12, about its middle. */
export const PIECES: Record<marrowGame.Help, (brush: Brush, x: number, y: number) => void> = {
  bung(brush, x, y) {
    outlined(brush, '#D9A86C', x - 6, y - 5, 9, 10)
    outlined(brush, '#EFC78F', x + 1, y - 6, 5, 12)
    for (const [spotX, spotY] of [[-4, -2], [-1, 1], [-3, 2]] as const)
      box(brush, '#A2683A', x + spotX, y + spotY, 1, 1)
  },
  filler(brush, x, y) {
    oval(brush, PLUM, x - 7, y - 5, 15, 10)
    oval(brush, '#FFFFFF', x - 6, y - 4, 13, 8)
    oval(brush, '#F6A8C6', x - 5, y - 3, 11, 4)
    for (const [spotX, spotY, colour] of [[-3, -2, YELLOW], [1, -3, TEAL], [3, -1, CORAL]] as const)
      box(brush, colour, x + spotX, y + spotY, 2, 1)
  },
  sleeve(brush, x, y) {
    outlined(brush, CORAL, x - 5, y - 6, 10, 13)
    for (let ring = 0; ring < 5; ring++)
      box(brush, '#B23F3A', x - 4, y - 4 + ring * 2, 8, 1)
    box(brush, PLUM, x + 2, y - 4, 2, 9)
  },
}

/** Red, blue and yellow, with a number on: 13 by 18, hanging from its middle. */
export function drawRosette(brush: Brush, place: number, x: number, y: number) {
  const [colour, dark] = ([[CORAL, '#B23F3A'], ['#4F8FCB', '#33669B'], [YELLOW, '#C98622']] as const)[place]!
  for (const tail of [-3, 1])
    outlined(brush, dark, x + tail, y + 3, 4, 9)
  roundThing(brush, colour, x - 6, y - 6, 13, 13)
  roundThing(brush, CREAM, x - 4, y - 4, 9, 9)
  write(brush, String(place + 1), x - 1, y - 2, PLUM)
}
