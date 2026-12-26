import type { Tones } from '../kit/colours'
import type { Stuff } from '../mat/carve'
import type { Brush } from '../paint'
import type { Corner, Draw, Marks, Outline } from './shape'
import { TONES } from '../kit/colours'
import { DEEP, GLINT, STUFF } from '../mat/carve'
import { box, picture, PLUM } from '../paint'
import { along, oval, solid, toothed } from './shape'

/** Bits that are in nearly everything: screws, gears, springs and wires. And the few marks that go on a lot of other bits. */

export const made = ({ light, main, shade, dark }: Tones): Stuff => [light, main, shade, dark]

export const CREAMY = made(TONES.cream)
export const CORAL = made(TONES.coral)
export const TEAL = made(TONES.teal)
export const YELLOW = made(TONES.yellow)
export const BLUE = made(TONES.blue)
export const PINK = made(TONES.pink)
export const PLUMMY = made(TONES.plum)
export const HONEY = made(TONES.honey)
export const CHESTNUT = made(TONES.chestnut)
export const IRON = made(TONES.iron)
export const { steel: STEEL, brass: BRASS, leaf: LEAF, rubber: RUBBER } = STUFF

/** All of these, one over the other. */
export const marked = (...marks: Marks[]): Marks => (brush, width, height) => marks.forEach(mark => mark(brush, width, height))

/** A line of light across the top left of something smooth. */
export const shiny: Marks = (brush, width, height) => {
  const long = Math.max(2, Math.round(Math.min(width, height) * 0.3))
  for (let step = 0; step < long; step++)
    box(brush, GLINT, 4 + step, 3 + long - step, step % 4 === 3 ? 0 : 2, 1)
}

/** Rows of slots to let the heat or the noise out. Places are parts of the whole, from 0 to 1. */
export function slots(colour: string, count: number, [left, top]: Corner, [right, bottom]: Corner, thick = 2): Marks {
  return (brush, width, height) => {
    for (let row = 0; row < count; row++) {
      const y = Math.round((top + (bottom - top) * (count === 1 ? 0.5 : row / (count - 1))) * height)
      box(brush, colour, Math.round(left * width) + 1, y, Math.round((right - left) * width) - 2, thick)
      box(brush, colour, Math.round(left * width), y, Math.round((right - left) * width), Math.max(1, thick - 1))
    }
  }
}

/** A hole that a screw goes in. Screws are always this big, so it is too. */
export function screwHole(x: number, y: number): Marks {
  return (brush) => {
    box(brush, PLUM, x - 3, y - 2, 6, 4)
    box(brush, PLUM, x - 2, y - 3, 4, 6)
    box(brush, DEEP, x - 2, y - 2, 4, 4)
  }
}

export type Head = 'cross' | 'slot' | 'nut'

const slotted: Marks = (brush, width, height) => {
  for (let step = -4; step < 4; step++) {
    const [x, y] = [Math.floor(width / 2) + step, Math.floor(height / 2) - Math.round(step * 0.6) - 1]
    box(brush, PLUM, x, y, 1, 2)
  }
}
const crossed: Marks = (brush, width, height) => {
  box(brush, PLUM, width / 2 - 3, height / 2 - 1, 6, 2)
  box(brush, PLUM, width / 2 - 1, height / 2 - 3, 2, 6)
}
const six: Outline = (x, y, width, height) => {
  const [across, down] = [Math.abs(x / width * 2 - 1), Math.abs(y / height * 2 - 1)]
  return across <= 0.9 && down + across * 0.55 <= 1.02
}
const bored: Marks = (brush, width, height) => {
  box(brush, PLUM, width / 2 - 2, height / 2 - 3, 4, 6)
  box(brush, PLUM, width / 2 - 3, height / 2 - 2, 6, 4)
  box(brush, DEEP, width / 2 - 2, height / 2 - 2, 4, 4)
  box(brush, GLINT, width / 2 - 1, height / 2 + 1, 2, 1)
}

/** The top of a screw. */
export function screw(stuff: Stuff = STEEL, head: Head = 'cross'): Draw {
  return head === 'nut' ? solid(six, stuff, bored) : solid(oval, stuff, head === 'cross' ? crossed : slotted)
}

/** The same screw once it is out, lying on its side with its thread showing. */
export function screwDown([lit, face, shade, edge]: Stuff = STEEL): Draw {
  const outline: Outline = (x, y, width, height) => {
    const down = Math.abs(y - height / 2)
    return x < 3.5 ? down < height / 2 - (x < 1 ? 1 : 0) : down < (x > width - 3 ? width - x : 2.6)
  }
  return solid(outline, [lit, face, shade, edge], (brush, width, height) => {
    for (let x = 5; x < width - 3; x += 3) {
      box(brush, edge, x, height / 2 - 3, 1, 3)
      box(brush, edge, x + 1, height / 2, 1, 3)
      box(brush, lit, x + 1, height / 2 - 2, 1, 2)
    }
  })
}

/** Lying in the row with the others. */
export const SCREW_DOWN = { width: 13, height: 8, draw: screwDown() }

export function gear(teeth: number, stuff: Stuff = BRASS, bore = 0.2): Draw {
  return solid(toothed(teeth, bore), stuff, (brush, width, height) => {
    const [middleX, middleY] = [width / 2, height / 2]
    const reach = Math.min(width, height) / 2
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const out = Math.hypot(x + 0.5 - middleX, y + 0.5 - middleY) / reach
        const turn = Math.atan2(y + 0.5 - middleY, x + 0.5 - middleX) / (Math.PI * 2) * 5
        // Five windows in a big one, which is how you can tell when it goes round.
        if (reach > 9 && out > 0.42 && out < 0.62 && turn - Math.floor(turn) > 0.32)
          box(brush, stuff[3], x, y, 1, 1)
        else if (out > bore && out < bore + 0.12)
          box(brush, stuff[2], x, y, 1, 1)
      }
    }
  })
}

/** A coil, seen from the side: each turn comes down the front in the light, and goes back up behind in the dark. */
export function coil(stuff: Stuff = STEEL, turns = 3): Draw {
  const share = 1 / (turns + 0.5)
  const front: Outline = (x, y, width, height) => Array.from({ length: turns + 1 }, (_, turn) => turn).some((turn) => {
    const down = (y - 1) / (height - 2)
    const middle = 3 + (turn + down * 0.5) * share * (width - 6)
    // Round at the top and the bottom, where it goes out of sight.
    const wide = 3 * Math.min(1, Math.sqrt(Math.min(down, 1 - down) * 8))
    return Math.abs(x - middle) <= wide
  })
  const near = solid(front, stuff, undefined, { light: 0, dark: 1 })
  return (width, height) => picture(width, height, (brush) => {
    for (let turn = 0; turn < turns; turn++) {
      for (let y = 2; y < height - 2; y++)
        box(brush, stuff[3], Math.round(3 + (turn + 1 - (y / height) * 0.5) * share * (width - 6)) - 1, y, 2, 1)
    }
    brush.drawImage(near(width, height), 0, 0)
  })
}

/** A flat spring, wound round and round itself, as in a clock. */
export function mainspring(stuff: Stuff = STEEL): Draw {
  const ways: Corner[] = Array.from({ length: 34 }, (_, step) => {
    const [turn, out] = [step / 34 * Math.PI * 2 * 3.1, 0.07 + step / 34 * 0.43]
    return [0.5 + Math.cos(turn) * out, 0.5 + Math.sin(turn) * out]
  })
  return solid(along(3, ...ways), [stuff[0], stuff[0], stuff[1], stuff[2]], undefined, { light: 0, dark: 1 })
}

/** A cable or a wire through some points, which are parts of the whole from 0 to 1. */
export const wire = (stuff: Stuff, thick: number, ...points: Corner[]): Draw => solid(along(thick, ...points), stuff, undefined, { light: 0, dark: 1 })

/** Dots all over, for crumbs and flour and sand. Always in the same places. */
export function crumbs(colour: string, every: number, big = 1): Marks {
  return (brush: Brush, width, height) => {
    for (let row = 0; row * every < height; row++) {
      for (let column = 0; column * every < width; column++) {
        const [x, y] = [(column * 7 + row * 5) % every, (column * 5 + row * 3) % every]
        box(brush, colour, column * every + x, row * every + y, big + (column + row) % 2, big)
      }
    }
  }
}
