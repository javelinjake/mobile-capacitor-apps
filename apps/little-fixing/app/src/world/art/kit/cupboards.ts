import type { Brush } from '../paint'
import type { Tone, Tones } from './colours'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from '../paint'
import { tones } from './colours'

/** Tall things that stand against a wall and hold other things. Sprites, with their shadows, feet on the bottom row. */

/** A panel let into the front of something: a door or a drawer. */
export function panel(brush: Brush, { main, shade: dark }: Tones, x: number, y: number, wide: number, tall: number) {
  box(brush, dark, x, y, wide, tall)
  box(brush, main, x + 1, y + 1, wide - 2, tall - 2)
}

/** The case of a cupboard: top, sides and a plinth. */
function carcass(brush: Brush, { light, main, dark }: Tones, wide: number, tall: number) {
  shade(brush, 1, tall - 1, wide - 2, 4)
  outlined(brush, main, 0, 0, wide, tall)
  box(brush, light, 1, 1, wide - 2, 3)
  box(brush, dark, 1, tall - 4, wide - 2, 3)
}

/** A wardrobe with two doors, 34 by 60. */
export function paintWardrobe({ tone = 'chestnut' }: { tone?: Tone } = {}) {
  return picture(34, 60, (brush) => {
    const wood = tones(tone)
    carcass(brush, wood, 34, 57)
    outlined(brush, wood.main, 0, 0, 34, 6)
    box(brush, wood.light, 1, 1, 32, 2)
    for (const door of [3, 18]) {
      panel(brush, wood, door, 8, 13, 28)
      box(brush, wood.light, door + 1, 9, 11, 1)
      panel(brush, wood, door, 38, 13, 13)
      box(brush, wood.light, door + 1, 39, 11, 1)
    }
    box(brush, PLUM, 16, 7, 1, 46)
    box(brush, '#FFE08A', 14, 34, 2, 3)
    box(brush, '#FFE08A', 18, 34, 2, 3)
  })
}

const SPINES = [CORAL, TEAL, YELLOW, '#8FA3E8', CREAM, '#48B06E', '#A03A50', '#5A5280', '#F093B4']

/** A row of books on a shelf, no two the same height, one or two leaning on the rest. */
export function books(brush: Brush, x: number, y: number, wide: number, tall: number, salt = 0) {
  let across = 0
  for (let book = 0; across < wide - 1; book++) {
    const thick = Math.min(wide - across, 2 + Math.floor(scatter(book, salt, 81) * 2))
    const short = Math.floor(scatter(book, salt, 82) * 4)
    // Now and then a gap, where one has been borrowed.
    if (scatter(book, salt, 83) > 0.12) {
      box(brush, SPINES[Math.floor(scatter(book, salt, 84) * SPINES.length)]!, x + across, y + short, thick, tall - short)
      box(brush, 'rgba(32, 18, 58, 0.3)', x + across + thick - 1, y + short, 1, tall - short)
      if (thick > 2)
        box(brush, 'rgba(255, 255, 255, 0.5)', x + across, y + short + 2, 1, 1)
    }
    across += thick
  }
}

/** A bookcase full of books, `wide` by 56. */
export function paintBookcase({ tone = 'chestnut', wide = 34, salt = 0 }: { tone?: Tone, wide?: number, salt?: number } = {}) {
  return picture(wide, 56, (brush) => {
    const wood = tones(tone)
    carcass(brush, wood, wide, 53)
    for (let shelf = 0; shelf < 3; shelf++) {
      const top = 5 + shelf * 15
      box(brush, wood.dark, 3, top, wide - 6, 13)
      shade(brush, 3, top, wide - 6, 2, 0.35)
      books(brush, 3, top + 3, wide - 6, 10, salt + shelf)
      box(brush, wood.light, 1, top + 13, wide - 2, 1)
    }
  })
}

/** The kitchen dresser with plates and mugs on it, 48 by 61. `plates` are the colours in the middles of the plates. */
export function paintDresser({ tone = 'chestnut', plates = ['#8FD6CC', '#FFE1B0', '#8FA3E8', '#FF9A86'] }: { tone?: Tone, plates?: readonly string[] } = {}) {
  return picture(48, 61, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, 57, 46, 4)
    outlined(brush, wood.main, 0, 0, 48, 58)
    box(brush, wood.light, 1, 1, 46, 2)
    box(brush, wood.dark, 3, 5, 42, 24)
    for (const shelf of [15, 27])
      box(brush, wood.light, 3, shelf, 42, 2)
    plates.forEach((colour, plate) => {
      outlined(brush, CREAM, 5 + plate * 10, 6, 9, 9)
      box(brush, colour, 8 + plate * 10, 9, 3, 3)
    })
    for (const [x, colour] of [[6, CORAL], [14, TEAL], [22, CREAM], [35, YELLOW]] as const)
      mug(brush, colour, x, 20)
    box(brush, tones('honey').main, 1, 30, 46, 4)
    for (const drawer of [3, 25]) {
      for (const top of [37, 47]) {
        panel(brush, { ...wood, main: wood.light }, drawer, top, 20, 8)
        box(brush, YELLOW, drawer + 8, top + 3, 4, 1)
      }
    }
  })
}

/** One mug, 6 by 7, or 8 wide with its handle. */
export function mug(brush: Brush, colour: string, x: number, y: number, hasHandle = false) {
  if (hasHandle) {
    outlined(brush, colour, x + 4, y + 2, 4, 4)
    box(brush, PLUM, x + 5, y + 3, 1, 2)
  }
  outlined(brush, colour, x, y, 6, 7)
  box(brush, 'rgba(255, 255, 255, 0.5)', x + 1, y + 1, 1, 5)
}

/** A chest of drawers, `wide` by `14 + rows * 8`: 30 by 38 unless you say, with a top to put things on from 2 down. */
export function paintDrawers({ tone = 'chestnut', wide = 30, rows = 3 }: { tone?: Tone, wide?: number, rows?: number } = {}) {
  const tall = 11 + rows * 8
  return picture(wide, tall + 3, (brush) => {
    const wood = tones(tone)
    carcass(brush, wood, wide, tall)
    box(brush, wood.light, 1, 1, wide - 2, 5)
    box(brush, wood.shade, 1, 6, wide - 2, 1)
    for (let row = 0; row < rows; row++) {
      panel(brush, wood, 2, 8 + row * 8, wide - 4, 7)
      for (const knob of wide > 24 ? [6, wide - 8] : [wide / 2 - 1])
        box(brush, '#FFE08A', knob, 11 + row * 8, 2, 1)
    }
  })
}

/** A low cupboard with doors, `wide` by 28, and a top to put a television or a radio on, from 3 down. */
export function paintSideboard({ tone = 'honey', wide = 44 }: { tone?: Tone, wide?: number } = {}) {
  return picture(wide, 28, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, 24, wide - 2, 4)
    for (const leg of [3, wide - 7])
      outlined(brush, wood.dark, leg, 20, 4, 7)
    outlined(brush, wood.main, 0, 0, wide, 22)
    box(brush, wood.light, 1, 1, wide - 2, 5)
    box(brush, wood.shade, 1, 6, wide - 2, 1)
    const doors = Math.max(2, Math.round((wide - 4) / 14))
    const each = Math.floor((wide - 4) / doors)
    for (let door = 0; door < doors; door++) {
      panel(brush, wood, 2 + door * each, 8, each - 1, 11)
      box(brush, '#FFE08A', door % 2 === 0 ? door * each + each - 2 : 4 + door * each, 13, 1, 2)
    }
  })
}

/** A glass-fronted cabinet with a small collection in it, 30 by 52. `things` are the colours of what is on the shelves. */
export function paintCabinet({ tone = 'walnut', things = [CREAM, '#8FA3E8', CORAL, YELLOW, '#48BDAA'] }: { tone?: Tone, things?: readonly string[] } = {}) {
  return picture(30, 52, (brush) => {
    const wood = tones(tone)
    carcass(brush, wood, 30, 49)
    box(brush, '#A9C6D2', 4, 6, 22, 26)
    for (let shelf = 0; shelf < 2; shelf++) {
      for (let thing = 0; thing < 4; thing++) {
        const tall = 4 + Math.floor(scatter(thing, shelf, 91) * 4)
        box(brush, PLUM, 5 + thing * 5, 16 - tall + shelf * 13, 4, tall + 1)
        box(brush, things[(thing + shelf * 3) % things.length]!, 6 + thing * 5, 17 - tall + shelf * 13, 2, tall)
      }
      box(brush, wood.light, 4, 18 + shelf * 13, 22, 1)
    }
    for (let glint = 0; glint < 9; glint++)
      box(brush, 'rgba(255, 255, 255, 0.45)', 14 - glint, 7 + glint, 3, 1)
    box(brush, wood.main, 14, 5, 2, 28)
    for (const door of [3, 16])
      panel(brush, wood, door, 35, 11, 9)
  })
}

/** The cupboard with the jumpers in, 30 by 54, its doors off. Without `hasPegs` the middle shelf has come down on one side. */
export function paintJumperCupboard({ tone = 'cream', hasPegs = true }: { tone?: Tone, hasPegs?: boolean } = {}) {
  return picture(30, 54, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, 50, 28, 4)
    outlined(brush, wood.main, 0, 0, 30, 52)
    box(brush, wood.light, 1, 1, 28, 2)
    box(brush, PLUM, 3, 4, 24, 45)
    box(brush, '#6E4530', 4, 5, 22, 43)
    shade(brush, 4, 5, 22, 3, 0.35)
    jumpers(brush, 5, 18, 0, [CORAL, '#48BDAA'])
    jumpers(brush, 5, 48, 0, ['#8FA3E8', YELLOW])
    box(brush, wood.main, 4, 18, 22, 2)
    if (hasPegs) {
      jumpers(brush, 5, 33, 0, ['#48B06E', '#F093B4'])
      box(brush, wood.main, 4, 33, 22, 2)
    }
    else {
      // It has slid to the right, jumpers and all.
      jumpers(brush, 5, 31, 1, ['#48B06E', '#F093B4'])
      for (let across = 0; across < 22; across++)
        box(brush, wood.main, 4 + across, 30 + Math.floor(across / 3), 1, 2)
    }
  })
}

/** Two piles of folded jumpers standing on `base`, the second one `drop` steps lower. */
function jumpers(brush: Brush, x: number, base: number, drop: number, colours: readonly [string, string]) {
  colours.forEach((colour, pile) => {
    const left = x + pile * 11
    const bottom = base + pile * drop * 4
    for (let fold = 0; fold < 3; fold++) {
      box(brush, colour, left, bottom - 3 - fold * 3, 9, 3)
      shade(brush, left, bottom - 1 - fold * 3, 9, 1, 0.3)
    }
    box(brush, CREAM, left + 3, bottom - 6, 3, 1)
  })
}

/** Arthur's model train in a glass case on a stand, 48 by 36. Until `isCoupled`, the carriage has been left behind. */
export function paintTrainCase({ tone = 'walnut', isCoupled = true }: { tone?: Tone, isCoupled?: boolean } = {}) {
  return picture(48, 36, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, 32, 46, 4)
    outlined(brush, wood.main, 0, 17, 48, 17)
    box(brush, wood.light, 1, 18, 46, 1)
    box(brush, wood.shade, 1, 30, 46, 3)
    outlined(brush, '#FFE08A', 17, 23, 14, 4)
    outlined(brush, '#BFDDE8', 0, 0, 48, 19)
    box(brush, '#48B06E', 1, 14, 46, 4)
    box(brush, '#6B748A', 1, 15, 46, 1)
    // The engine, then the carriage it should be pulling.
    outlined(brush, '#2B9C8F', 28, 7, 12, 8)
    outlined(brush, '#2B9C8F', 26, 4, 6, 10)
    box(brush, PLUM, 36, 4, 2, 4)
    box(brush, '#FFE08A', 28, 6, 2, 2)
    const carriage = isCoupled ? 12 : 5
    outlined(brush, CORAL, carriage, 6, 13, 9)
    for (const pane of [2, 5, 8])
      box(brush, '#FFF3DC', carriage + pane, 8, 2, 3)
    if (isCoupled)
      box(brush, PLUM, 24, 12, 3, 1)
    for (const wheel of [carriage + 2, carriage + 8, 28, 32, 36])
      box(brush, PLUM, wheel, 14, 3, 2)
    for (let glint = 0; glint < 11; glint++)
      box(brush, 'rgba(255, 255, 255, 0.5)', 21 - glint, 2 + glint, 2, 1)
  })
}
