import type { regattaGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { wordsWide, write } from '../../kit/letters'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, YELLOW } from '../../paint'

/** Your boat, close enough to see the lines in it, with the nut where you put it. */

type Boat = regattaGame.Boat

/** Its middle is at `BOAT_WIDE / 2`, and it floats at `FLOATS`. */
export const BOAT_WIDE = 100
const BOAT_TALL = 86
const [FLOATS, DECK, MIDDLE] = [74, 60, 50]

/** Rows of plastic, one on another, pointed at the front. */
function printed(brush: Brush, x: number, y: number, wide: number, tall: number, colour: string, light: string) {
  for (let row = 0; row < tall; row++) {
    const nose = Math.round(row * 1.15 + (row / tall) ** 2 * 5)
    const tail = Math.round(row * 0.4)
    box(brush, PLUM, x + tail - 1, y + row, wide - nose - tail + 2, 1)
    box(brush, row === tall - 1 ? PLUM : row % 3 === 0 ? light : row % 3 === 2 ? 'rgba(42, 31, 61, 0)' : colour, x + tail, y + row, wide - nose - tail, 1)
    if (row % 3 === 2 && row < tall - 1)
      box(brush, '#D4503F', x + tail, y + row, wide - nose - tail, 1)
  }
  outlined(brush, '#F9A595', x - 2, y - 2, wide + 3, 4)
}

interface Shape {
  x: number
  wide: number
  tall: number
}
const SHAPES: Record<regattaGame.HullId, Shape> = {
  wide: { x: 18, wide: 66, tall: 20 },
  long: { x: 4, wide: 94, tall: 13 },
  twin: { x: 14, wide: 74, tall: 11 },
}

/** A brass one, as big as a boiled egg, off something that has gone to sea. */
function nut(brush: Brush, x: number, y: number) {
  for (let row = 0; row < 11; row++) {
    const inset = Math.max(0, 3 - row, row - 7)
    box(brush, PLUM, x + inset, y + row, 14 - inset * 2, 1)
    if (row > 0 && row < 10)
      box(brush, row < 4 ? '#FFD36B' : row < 8 ? YELLOW : '#C98F24', x + inset + 1, y + row, 12 - inset * 2, 1)
  }
  roundThing(brush, '#7A4A2B', x + 4, y + 3, 6, 5)
}

function paintBoat({ hull, weight }: Boat, name: string) {
  return picture(BOAT_WIDE, BOAT_TALL, (brush) => {
    const { x, wide, tall } = SHAPES[hull]
    if (hull === 'twin') {
      printed(brush, x - 8, DECK, wide, tall, '#B8443C', '#C94C3C')
      for (const strut of [28, 62])
        outlined(brush, '#D9604E', strut, DECK + 2, 7, 9)
    }
    const deck = hull === 'twin' ? DECK + 7 : DECK
    box(brush, PLUM, MIDDLE - 2, 6, 5, deck - 6)
    box(brush, '#C99A5B', MIDDLE - 1, 7, 3, deck - 7)
    box(brush, '#E9C98A', MIDDLE - 1, 7, 1, deck - 7)
    for (let row = 0; row < 40; row++) {
      const out = Math.round(26 * Math.sin(Math.PI * (0.13 + 0.62 * row / 39)))
      box(brush, PLUM, MIDDLE + 3, 9 + row, out + 2, 1)
      box(brush, row % 10 < 5 ? '#FFFFFF' : '#EDE6F4', MIDDLE + 3, 9 + row, out + 1, 1)
    }
    box(brush, PLUM, MIDDLE + 3, 8, 11, 1)
    box(brush, PLUM, MIDDLE + 3, 49, 20, 1)
    nut(brush, MIDDLE + 7, 24)
    box(brush, YELLOW, MIDDLE + 1, 3, 9, 4)
    box(brush, PLUM, MIDDLE, 2, 1, 6)
    const at = { front: x + wide - 26, middle: MIDDLE - 7, back: x + 5 }[weight]
    nut(brush, at, deck - 11)
    printed(brush, hull === 'twin' ? x + 6 : x, deck, wide, tall, CORAL, '#F28A7A')
    const words = name.toUpperCase()
    const left = Math.round((hull === 'twin' ? x + 6 : x) + (wide - 10 - wordsWide(words)) / 2)
    outlined(brush, CREAM, left - 3, deck + 3, wordsWide(words) + 6, 8)
    write(brush, words, left, deck + 5, PLUM)
  })
}

const painted = new Map<string, HTMLCanvasElement>()

/** On the water at `x`, `y`, with its nose `nose` pixels up at the end and the rest of it to match. */
export function floatBoat(brush: Brush, boat: Boat, name: string, x: number, y: number, nose: number) {
  const key = `${boat.hull}/${boat.weight}/${name}`
  const known = painted.get(key) ?? paintBoat(boat, name)
  painted.set(key, known)
  const [left, top] = [Math.round(x - BOAT_WIDE / 2), Math.round(y - FLOATS)]
  oval(brush, 'rgba(32, 18, 58, 0.24)', left + 10, top + FLOATS - 4, BOAT_WIDE - 22, 10)
  for (let column = 0; column < BOAT_WIDE; column += 2)
    brush.drawImage(known, column, 0, 2, BOAT_TALL, left + column, top - Math.round((column / BOAT_WIDE - 0.5) * 2 * nose), 2, BOAT_TALL)
}
