import type { regattaGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, TEAL, YELLOW } from '../../paint'

/**
 * The six toy boats, all going to the right. Dov’s has a price on it, Wren’s has a digger on it, Noor’s is a form, Fitz’s is
 * half a courgette and Len’s has come out as a tram. Yours was printed, so if you look closely it has lines all the way up.
 */

/** Everything floats at `WATERLINE`, and its middle is `TOY_WIDE / 2`. */
export const TOY_WIDE = 32
export const TOY_TALL = 34
export const WATERLINE = 31

type SailSet = regattaGame.SailSet
export type ToyId = regattaGame.HullId | 'Dov' | 'Wren' | 'Noor' | 'Fitz' | 'Len'

const [MAST, DECK] = [15, 24]
const WIDE: Record<SailSet, number> = { in: 4, half: 8, out: 13 }

/** A sail hung on the mast: narrow when it is hauled in, and as fat as a cheek when it is let right out. */
function sail(brush: Brush, set: SailSet, main: string, stripe: string, top = 4) {
  const wide = WIDE[set]
  const tall = DECK - 3 - top
  for (let row = 0; row < tall; row++) {
    const through = row / (tall - 1)
    const out = Math.max(1, Math.round(wide * Math.sin(Math.PI * (0.16 + 0.62 * through))))
    box(brush, PLUM, MAST + 1, top + row, out + 2, 1)
    box(brush, row % 6 < 3 ? main : stripe, MAST + 1, top + row, out + 1, 1)
  }
  box(brush, PLUM, MAST + 1, top - 1, Math.max(2, Math.round(wide * 0.45)), 1)
  box(brush, PLUM, MAST + 1, DECK - 3, Math.max(3, Math.round(wide * 0.75)), 1)
}

function mast(brush: Brush, colour = '#C99A5B', top = 1) {
  box(brush, PLUM, MAST - 1, top, 3, DECK - top + 1)
  box(brush, colour, MAST, top + 1, 1, DECK - top)
}

/** Pointed at the front and square at the back. */
function hull(brush: Brush, x: number, y: number, wide: number, tall: number, colour: string, light: string) {
  for (let row = 0; row < tall; row++) {
    const nose = Math.round(row * 1.1)
    const tail = Math.round(row * 0.35)
    box(brush, PLUM, x + tail, y + row, wide - nose - tail, 1)
    if (row > 0 && row < tall - 1)
      box(brush, row % 2 === 1 ? light : colour, x + tail + 1, y + row, wide - nose - tail - 2, 1)
  }
  box(brush, PLUM, x, y, wide, 1)
}

const yours: Record<regattaGame.HullId, (brush: Brush) => void> = {
  wide: brush => hull(brush, 4, DECK - 1, 24, 9, CORAL, '#F07A68'),
  long: brush => hull(brush, 0, DECK + 1, 32, 6, CORAL, '#F07A68'),
  twin: (brush) => {
    hull(brush, 1, DECK - 1, 26, 5, '#C94C3C', '#D9604E')
    box(brush, PLUM, 7, DECK + 2, 3, 3)
    box(brush, PLUM, 18, DECK + 2, 3, 3)
    hull(brush, 5, DECK + 3, 26, 5, CORAL, '#F07A68')
  },
}

const paints: Record<ToyId, (brush: Brush, set: SailSet) => void> = {
  wide: paintYours('wide'),
  long: paintYours('long'),
  twin: paintYours('twin'),
  Dov(brush, set) {
    mast(brush)
    sail(brush, set, YELLOW, '#FFD36B')
    hull(brush, 3, DECK, 26, 8, '#C98F24', '#E0A63A')
    // The ticket, which is tied on, and has been changed.
    box(brush, PLUM, 6, DECK - 5, 1, 6)
    outlined(brush, CREAM, 1, DECK - 10, 10, 8)
    box(brush, CORAL, 4, DECK - 8, 3, 1)
    box(brush, CORAL, 4, DECK - 7, 1, 3)
    box(brush, CORAL, 3, DECK - 5, 5, 1)
  },
  Wren(brush, set) {
    mast(brush)
    sail(brush, set, '#F093B4', '#FFFFFF')
    hull(brush, 4, DECK, 25, 8, '#4F8FCB', '#6BA6DC')
    // The captain. He can dig.
    outlined(brush, YELLOW, 3, DECK - 9, 9, 7)
    box(brush, '#BFE0D8', 8, DECK - 8, 3, 3)
    box(brush, PLUM, 2, DECK - 3, 11, 3)
    box(brush, '#8B83B0', 4, DECK - 2, 2, 1)
    box(brush, '#8B83B0', 8, DECK - 2, 2, 1)
    for (let step = 0; step < 6; step++)
      box(brush, step === 5 ? PLUM : YELLOW, 11 + step, DECK - 11 + Math.abs(step - 2), 2, 2)
  },
  Noor(brush) {
    // Folded, the way everybody knows, and it was filled in first.
    for (let row = 0; row < 14; row++) {
      box(brush, PLUM, MAST - Math.floor(row * 0.75) - 1, DECK - 12 + row, Math.floor(row * 0.75) * 2 + 3, 1)
      box(brush, '#FFFFFF', MAST - Math.floor(row * 0.75), DECK - 12 + row, Math.floor(row * 0.75) + 1, 1)
      box(brush, '#D9DCEC', MAST + 1, DECK - 12 + row, Math.floor(row * 0.75), 1)
    }
    for (const [x, y, wide] of [[11, 18, 4], [10, 20, 5], [8, 22, 7]] as const)
      box(brush, '#7C8AA8', x, y, wide, 1)
    for (let row = 0; row < 9; row++) {
      box(brush, PLUM, 1 + row, DECK - 1 + row, 30 - row * 2, 1)
      box(brush, row < 2 ? '#D9DCEC' : '#FFFFFF', 2 + row, DECK - 1 + row, 28 - row * 2, 1)
    }
    box(brush, PLUM, 9, DECK + 7, 14, 1)
    outlined(brush, CORAL, 20, DECK + 1, 6, 4)
  },
  Fitz(brush, set) {
    // A lolly stick, and one of its own leaves.
    mast(brush, '#EFD3A0', 5)
    const wide = WIDE[set] + 2
    oval(brush, PLUM, MAST, 4, wide + 3, 16)
    oval(brush, '#5FB36A', MAST, 5, wide + 2, 14)
    for (let vein = 0; vein < 4; vein++)
      box(brush, '#A5DE8C', MAST + 1, 7 + vein * 3, Math.max(1, wide - 2 - Math.abs(vein - 1) * 2), 1)
    roundThing(brush, '#3F8F4F', 0, DECK - 1, 30, 10)
    oval(brush, '#2F6F3F', 3, DECK + 5, 24, 3)
    for (let stripe = 5; stripe < 24; stripe += 5)
      box(brush, '#6FBF6A', stripe, DECK + 2, 3, 1)
    roundThing(brush, '#E9F3C4', 25, DECK, 6, 8)
    box(brush, '#C9DE94', 27, DECK + 2, 2, 4)
    outlined(brush, '#8FBF5A', 0, DECK + 1, 4, 4)
  },
  Len(brush, set) {
    outlined(brush, TEAL, 2, DECK - 7, 28, 14)
    box(brush, '#157A74', 3, DECK + 3, 26, 3)
    box(brush, CREAM, 3, DECK + 1, 26, 1)
    for (let window = 0; window < 4; window++)
      outlined(brush, '#CDE8F2', 4 + window * 6, DECK - 5, 6, 6)
    outlined(brush, YELLOW, 26, DECK - 2, 3, 3)
    // Something to catch the wind with, on the pole for the wire.
    box(brush, PLUM, MAST - 1, 6, 3, DECK - 12)
    box(brush, '#8B83B0', MAST, 7, 1, DECK - 14)
    const wide = WIDE[set]
    outlined(brush, CREAM, MAST + 1, 5, wide + 2, 11)
    box(brush, TEAL, MAST + 2, 9, wide, 3)
  },
}

function paintYours(id: regattaGame.HullId) {
  return (brush: Brush, set: SailSet) => {
    mast(brush)
    sail(brush, set, '#FFFFFF', '#EDE6F4', 3)
    // A nut on the sail, so that everybody knows whose it is.
    if (set !== 'in') {
      roundThing(brush, YELLOW, MAST + 2, 10, 7, 7)
      box(brush, PLUM, MAST + 4, 12, 3, 3)
    }
    yours[id](brush)
  }
}

const painted = new Map<string, HTMLCanvasElement>()

export function paintToy(id: ToyId, set: SailSet): HTMLCanvasElement {
  const key = `${id}/${set}`
  const known = painted.get(key) ?? picture(TOY_WIDE, TOY_TALL, brush => paints[id](brush, set))
  painted.set(key, known)
  return known
}

/** Puts one down with its middle on the water at `x`, `y`. `lean` is how far the top of the mast is over, and `nose` how far the front is up. */
export function floatToy(brush: Brush, toy: HTMLCanvasElement, x: number, y: number, lean = 0, nose = 0) {
  const [left, top] = [Math.round(x - TOY_WIDE / 2), Math.round(y - WATERLINE)]
  if (Math.abs(nose) >= 1) {
    // A column at a time, for a boat going up a wave or down one.
    for (let column = 0; column < TOY_WIDE; column += 2)
      brush.drawImage(toy, column, 0, 2, TOY_TALL, left + column, top - Math.round((column / TOY_WIDE - 0.5) * 2 * nose), 2, TOY_TALL)
    return
  }
  if (Math.abs(lean) < 1)
    return void brush.drawImage(toy, left, top)
  for (let row = 0; row < TOY_TALL; row += 2)
    brush.drawImage(toy, 0, row, TOY_WIDE, 2, left + Math.round(lean * (WATERLINE - row) / WATERLINE), top + row, TOY_WIDE, 2)
}

/** Whose is whose, wherever there is only room for a dot. */
export const TOY_COLOURS: Record<'you' | 'Dov' | 'Wren' | 'Noor' | 'Fitz' | 'Len', string> = { you: CORAL, Dov: YELLOW, Wren: '#F093B4', Noor: '#FFFFFF', Fitz: '#5FB36A', Len: TEAL }
