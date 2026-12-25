import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, stamp, TEAL, YELLOW } from '../paint'
import { tones } from './colours'
import { mug } from './cupboards'
import { oval, roundThing } from './shapes'

/** A kitchen, or the back of a café. Sprites, with their shadows, feet on the bottom row, unless a line says painted on. */

const STEEL = tones('steel')

/** Cupboards with a worktop, `wide` by 45, like the ones in your kitchen. 16 for each door comes out best, and 2 more. `sink` is how far along to put one. */
export function paintUnits({ wide = 66, tone = 'teal', worktop = 'honey', sink }: { wide?: number, tone?: Tone, worktop?: Tone, sink?: number } = {}) {
  return picture(wide, 45, (brush) => {
    const front = tones(tone)
    const wood = tones(worktop)
    shade(brush, 1, 41, wide - 2, 4)
    outlined(brush, front.main, 0, 16, wide, 26)
    box(brush, front.shade, 1, 36, wide - 2, 5)
    const doors = Math.max(1, Math.round((wide - 2) / 16))
    const each = Math.floor((wide - 2) / doors)
    for (let door = 0; door < doors; door++) {
      box(brush, front.light, 3 + door * each, 21, each - 3, 13)
      box(brush, front.main, 4 + door * each, 22, each - 5, 11)
      box(brush, CREAM, door * each + each - 3, 26, 2, 2)
    }
    outlined(brush, wood.main, 0, 7, wide, 11)
    box(brush, wood.light, 1, 8, wide - 2, 3)
    box(brush, wood.shade, 1, 15, wide - 2, 2)
    if (sink !== undefined) {
      outlined(brush, STEEL.main, sink, 8, 18, 7)
      box(brush, STEEL.shade, sink + 2, 9, 14, 4)
      box(brush, STEEL.dark, sink + 8, 11, 2, 1)
      box(brush, PLUM, sink + 7, 0, 5, 10)
      box(brush, STEEL.main, sink + 8, 1, 3, 2)
      box(brush, STEEL.light, sink + 8, 3, 1, 6)
      box(brush, STEEL.main, sink + 9, 3, 2, 6)
    }
  })
}

/** Cupboards on the wall over a worktop, `wide` by 20. Painted on. */
export function wallCupboards(brush: Brush, x: number, y: number, { wide = 48, tone = 'teal' }: { wide?: number, tone?: Tone } = {}) {
  const front = tones(tone)
  shade(brush, x + 1, y + 20, wide - 2, 2)
  outlined(brush, front.main, x, y, wide, 20)
  box(brush, front.light, x + 1, y + 1, wide - 2, 1)
  const doors = Math.max(1, Math.round((wide - 2) / 16))
  const each = Math.floor((wide - 2) / doors)
  for (let door = 0; door < doors; door++) {
    box(brush, front.light, x + 3 + door * each, y + 4, each - 3, 13)
    box(brush, front.main, x + 4 + door * each, y + 5, each - 5, 11)
    box(brush, CREAM, x + door * each + (door % 2 === 0 ? each - 3 : 5), y + 12, 2, 2)
  }
}

/** A cooker, 24 by 43, its rings on top and a tea towel on the door. `pan` stands one on it. */
export function paintCooker({ tone = 'enamel', pan }: { tone?: Tone, pan?: Tone } = {}) {
  return picture(24, 43, (brush) => {
    const metal = tones(tone)
    shade(brush, 1, 39, 22, 4)
    outlined(brush, metal.main, 0, 9, 24, 31)
    // The top, seen from above.
    box(brush, '#3A3458', 1, 10, 22, 9)
    for (const [x, y] of [[3, 11], [13, 11], [3, 15], [13, 15]] as const)
      box(brush, '#7D74A8', x, y, 8, 2)
    box(brush, metal.light, 1, 19, 22, 1)
    for (const knob of [3, 8, 13, 18])
      box(brush, PLUM, knob, 21, 2, 2)
    outlined(brush, '#3A3458', 3, 25, 18, 11)
    box(brush, '#5A5280', 5, 27, 5, 3)
    box(brush, STEEL.main, 3, 24, 18, 1)
    box(brush, metal.shade, 1, 37, 22, 2)
    outlined(brush, CREAM, 12, 23, 7, 10)
    box(brush, CORAL, 13, 29, 5, 1)
    if (pan) {
      const enamel = tones(pan)
      outlined(brush, enamel.shade, 10, 5, 12, 4)
      outlined(brush, enamel.main, 1, 2, 12, 10)
      box(brush, enamel.light, 2, 5, 2, 5)
      outlined(brush, enamel.light, 1, 1, 12, 4)
      box(brush, PLUM, 6, 0, 2, 2)
    }
  })
}

/** A fridge, 22 by 48, with a drawing and a magnet or two on it. */
export function paintFridge({ tone = 'enamel' }: { tone?: Tone } = {}) {
  return picture(22, 48, (brush) => {
    const metal = tones(tone)
    shade(brush, 1, 44, 20, 4)
    for (const foot of [2, 16])
      box(brush, PLUM, foot, 43, 4, 3)
    outlined(brush, metal.main, 0, 0, 22, 44)
    box(brush, metal.light, 1, 1, 20, 4)
    box(brush, metal.light, 2, 6, 1, 35)
    box(brush, metal.shade, 18, 5, 3, 37)
    box(brush, metal.shade, 1, 40, 20, 3)
    box(brush, PLUM, 1, 15, 20, 1)
    for (const [y, tall] of [[9, 4], [18, 8]] as const) {
      box(brush, PLUM, 15, y, 2, tall)
      box(brush, STEEL.light, 15, y, 1, tall - 1)
    }
    // Somebody small drew this.
    box(brush, '#FFFFFF', 4, 20, 8, 9)
    box(brush, '#48B06E', 5, 26, 6, 2)
    box(brush, YELLOW, 9, 21, 2, 2)
    box(brush, CORAL, 5, 23, 3, 3)
    box(brush, TEAL, 7, 19, 2, 1)
    box(brush, CORAL, 4, 8, 2, 2)
  })
}

/** The kettle from your kitchen in any colour, 16 by 12. */
export function paintKettle({ tone = 'yellow' }: { tone?: Tone } = {}) {
  const { light, main, shade: dark } = tones(tone)
  return picture(16, 12, brush => stamp(brush, [
    '....KKKKKK......',
    '...K......K.....',
    '...K......K.....',
    '....KKKKKK......',
    '...KhhhhhhK..KK.',
    '..KhhYYYYYYKKyyK',
    '..KhYYYYYYYYyyK.',
    '.KhYYYYYYYYYyK..',
    '.KhYYYYYYYYyyK..',
    '.KYYYYYYYYYyyK..',
    '.KyyyyyyyyyyyK..',
    '..KKKKKKKKKKK...',
  ], { K: PLUM, Y: main, y: dark, h: light }))
}

/** A teapot, 16 by 11, or under a cosy if you give it one. */
export function paintTeapot({ tone = 'coral', cosy }: { tone?: Tone, cosy?: Tone } = {}) {
  const { light, main, shade: dark } = tones(cosy ?? tone)
  const pot = tones(tone)
  return picture(16, 11, (brush) => {
    stamp(brush, [
      '......KK........',
      '.....KhhK.......',
      '...KKKKKKKK.....',
      'KKKhhMMMMMMKKKK.',
      'KpKhMMMMMMMMK..K',
      'KppKMMMMMMMMK..K',
      '.KppMMMMMMMdK..K',
      '..KKMMMMMMddKKK.',
      '...KMMMMMdddK...',
      '...KdddddddK....',
      '....KKKKKKK.....',
    ], { K: PLUM, M: main, d: dark, h: light, p: pot.main })
    if (cosy) {
      for (const stripe of [4, 7])
        box(brush, CREAM, 4, stripe, 7, 1)
    }
  })
}

/** A cup on its saucer, 10 by 8. `paintSteam` goes 9 above it. */
export function paintCup({ tone = 'cream', saucer = 'cream' }: { tone?: Tone, saucer?: Tone } = {}) {
  return picture(10, 8, (brush) => {
    roundThing(brush, tones(saucer).main, 0, 4, 10, 4)
    outlined(brush, tones(tone).main, 6, 1, 4, 4)
    outlined(brush, tones(tone).main, 1, 0, 7, 6)
    box(brush, '#8A5A3C', 2, 1, 5, 1)
    box(brush, tones(tone).shade, 2, 4, 5, 1)
  })
}

/** Steam, two frames of it, 8 by 10. For a kettle, an urn or a cup of tea. */
export function paintSteam(frame = 0) {
  return picture(8, 10, (brush) => {
    const puffs = frame % 2 === 0 ? [[1, 7], [2, 5], [1, 3], [5, 6], [6, 4], [5, 1]] : [[2, 7], [1, 5], [2, 2], [6, 6], [5, 4], [6, 2]]
    puffs.forEach(([x, y], index) => box(brush, `rgba(255, 255, 255, ${0.8 - index % 3 * 0.2})`, x!, y!, 1, 2))
  })
}

/** A plate of something, 14 by 9: a slice of cake, a bun, a sandwich, or a heap of biscuits. */
export function paintPlate(food: 'cake' | 'bun' | 'sandwich' | 'biscuits' | 'empty' = 'cake') {
  return picture(14, 9, (brush) => {
    roundThing(brush, CREAM, 0, 3, 14, 6)
    oval(brush, '#E7DCEB', 2, 4, 10, 3)
    if (food === 'cake') {
      outlined(brush, '#F7D9A8', 3, 0, 8, 7)
      box(brush, '#F78E7C', 4, 1, 6, 2)
      box(brush, CORAL, 4, 4, 6, 1)
    }
    if (food === 'bun') {
      roundThing(brush, '#D6995E', 3, 0, 8, 7)
      box(brush, '#F0C998', 5, 1, 3, 1)
      box(brush, '#6E4530', 5, 3, 1, 1)
      box(brush, '#6E4530', 8, 2, 1, 1)
    }
    if (food === 'sandwich') {
      outlined(brush, CREAM, 2, 1, 10, 6)
      box(brush, '#48B06E', 3, 3, 8, 1)
      box(brush, CORAL, 3, 4, 8, 1)
      box(brush, '#D8C9AC', 3, 5, 8, 1)
    }
    if (food === 'biscuits') {
      for (const [x, y] of [[2, 3], [7, 3], [4, 0]] as const)
        roundThing(brush, '#C99257', x, y, 5, 4)
    }
  })
}

/** Cups hanging in a row, `wide` across and 16 tall, under a rail. Without `hasHooks` there is only the rail. Painted on. */
export function cupRail(brush: Brush, x: number, y: number, { wide = 60, hasHooks = true }: { wide?: number, hasHooks?: boolean } = {}) {
  outlined(brush, tones('honey').shade, x, y, wide, 4)
  if (!hasHooks)
    return
  const colours = [CREAM, CORAL, TEAL, YELLOW, '#8FA3E8']
  for (let cup = 0; cup * 9 + 9 < wide; cup++) {
    box(brush, PLUM, x + 5 + cup * 9, y + 4, 1, 3)
    mug(brush, colours[cup % colours.length]!, x + 2 + cup * 9, y + 7)
  }
}

/** Cups in a heap on a shelf, 30 by 14: what happens with no hooks. */
export function paintCupPile() {
  return picture(30, 14, (brush) => {
    const colours = [CORAL, CREAM, TEAL, YELLOW, '#8FA3E8', CREAM, CORAL]
    ;([[0, 7], [7, 7], [14, 7], [21, 7], [4, 3], [12, 2], [18, 3]] as const).forEach(([x, y], index) => mug(brush, colours[index]!, x, y, index % 2 === 0))
  })
}
