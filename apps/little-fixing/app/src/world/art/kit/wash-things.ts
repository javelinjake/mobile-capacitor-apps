import type { Tone } from './colours'
import { box, CREAM, outlined, picture, PLUM, shade } from '../paint'
import { tones } from './colours'
import { oval, roundThing } from './shapes'

/** Everything with taps. Sprites, with their shadows, feet on the bottom row. */

const WHITE = tones('enamel')
const STEEL = tones('steel')

/** A bath along the wall, 50 by 30, taps at the left. `water` fills it, with foam on top. */
export function paintBath({ panelTone = 'teal', water = false }: { panelTone?: Tone, water?: boolean } = {}) {
  return picture(50, 30, (brush) => {
    const side = tones(panelTone)
    shade(brush, 1, 26, 48, 4)
    outlined(brush, side.main, 1, 8, 48, 20)
    box(brush, side.light, 2, 17, 46, 1)
    box(brush, side.shade, 2, 25, 46, 2)
    for (const board of [12, 24, 36])
      box(brush, side.shade, board, 18, 1, 7)
    outlined(brush, WHITE.main, 0, 3, 50, 14)
    box(brush, WHITE.light, 1, 4, 48, 1)
    box(brush, WHITE.shade, 1, 14, 48, 2)
    outlined(brush, water ? '#8CD0DE' : WHITE.shade, 4, 5, 42, 8)
    if (water) {
      for (const [x, y, wide] of [[14, 6, 9], [20, 7, 13], [32, 6, 8], [26, 9, 10], [38, 9, 6]] as const)
        box(brush, '#FFFFFF', x, y, wide, 2)
      box(brush, '#D8F3F8', 8, 9, 6, 1)
    }
    else {
      box(brush, WHITE.main, 6, 9, 38, 3)
    }
    // Two taps and a spout.
    outlined(brush, STEEL.main, 3, 0, 3, 5)
    outlined(brush, STEEL.main, 9, 0, 3, 5)
    box(brush, PLUM, 5, 2, 5, 5)
    box(brush, STEEL.light, 6, 3, 3, 3)
  })
}

/** A shower in the corner, 30 by 66: tray, glass and a rail. While `isMended` is false the head hangs down by its hose. `isOn` runs the water. */
export function paintShower({ isMended = true, isOn = false, curtain }: { isMended?: boolean, isOn?: boolean, curtain?: Tone } = {}) {
  return picture(30, 66, (brush) => {
    shade(brush, 1, 63, 28, 3)
    box(brush, '#CFE5E6', 1, 1, 28, 52)
    for (let row = 7; row < 53; row += 7)
      box(brush, '#B5D3D4', 1, row, 28, 1)
    for (let column = 8; column < 29; column += 8)
      box(brush, '#B5D3D4', column, 1, 1, 52)
    outlined(brush, WHITE.main, 0, 50, 30, 14)
    box(brush, WHITE.shade, 3, 53, 24, 6)
    box(brush, PLUM, 14, 56, 2, 1)
    box(brush, WHITE.shade, 1, 60, 28, 3)
    // The rail, the tap and the head.
    box(brush, PLUM, 19, 6, 3, 30)
    box(brush, STEEL.main, 20, 7, 1, 28)
    outlined(brush, STEEL.main, 16, 36, 9, 5)
    box(brush, tones('coral').main, 17, 37, 2, 3)
    if (isMended) {
      outlined(brush, STEEL.main, 11, 8, 12, 5)
      box(brush, STEEL.light, 12, 9, 9, 1)
      for (let drop = 0; drop < (isOn ? 15 : 0); drop++)
        box(brush, '#FFFFFF', 12 + (drop % 5) * 2, 15 + (drop * 5) % 7 + Math.floor(drop / 5) * 11, 1, 3)
      box(brush, STEEL.dark, 23, 13, 1, 24)
    }
    else {
      box(brush, STEEL.dark, 23, 24, 1, 14)
      box(brush, STEEL.dark, 13, 23, 10, 1)
      box(brush, STEEL.dark, 13, 24, 1, 8)
      outlined(brush, STEEL.main, 9, 30, 6, 9)
    }
    // The edge of the glass, or a curtain pulled back.
    box(brush, PLUM, 0, 0, 30, 2)
    box(brush, STEEL.main, 1, 1, 28, 1)
    if (curtain) {
      outlined(brush, tones(curtain).main, 0, 2, 8, 54)
      box(brush, tones(curtain).light, 2, 3, 1, 52)
      box(brush, tones(curtain).shade, 5, 3, 1, 52)
    }
    else {
      box(brush, PLUM, 0, 2, 1, 50)
      box(brush, PLUM, 29, 2, 1, 50)
      for (let glint = 0; glint < 12; glint++)
        box(brush, 'rgba(255, 255, 255, 0.55)', 13 - glint, 14 + glint, 2, 1)
    }
  })
}

/** A toilet with its cistern, 18 by 34. */
export function paintToilet({ seat = 'honey' }: { seat?: Tone } = {}) {
  return picture(18, 34, (brush) => {
    const wood = tones(seat)
    shade(brush, 2, 30, 14, 4)
    outlined(brush, WHITE.main, 5, 22, 8, 11)
    box(brush, WHITE.shade, 9, 23, 3, 9)
    outlined(brush, WHITE.main, 1, 0, 16, 13)
    box(brush, WHITE.light, 2, 1, 14, 2)
    box(brush, WHITE.shade, 2, 10, 14, 2)
    box(brush, STEEL.dark, 3, 5, 3, 1)
    roundThing(brush, WHITE.main, 1, 13, 16, 15)
    roundThing(brush, wood.main, 1, 11, 16, 13)
    oval(brush, wood.light, 4, 12, 8, 3)
    roundThing(brush, '#8CD0DE', 4, 14, 10, 7)
    oval(brush, '#D8F3F8', 6, 15, 3, 2)
  })
}

/** A basin on a stand, 20 by 32, with a cup of toothbrushes. */
export function paintBasin() {
  return picture(20, 32, (brush) => {
    shade(brush, 4, 28, 12, 4)
    outlined(brush, WHITE.main, 7, 13, 6, 18)
    box(brush, WHITE.shade, 10, 14, 2, 16)
    outlined(brush, WHITE.main, 0, 5, 20, 12)
    box(brush, WHITE.light, 1, 6, 18, 1)
    box(brush, WHITE.shade, 1, 13, 18, 3)
    roundThing(brush, WHITE.shade, 3, 6, 14, 7)
    oval(brush, '#D8D2EA', 5, 9, 10, 3)
    outlined(brush, STEEL.main, 8, 1, 4, 7)
    box(brush, STEEL.light, 9, 2, 1, 5)
    box(brush, tones('coral').main, 15, 0, 1, 4)
    box(brush, tones('teal').light, 17, 1, 1, 3)
    outlined(brush, tones('yellow').main, 14, 3, 5, 5)
  })
}

/** A washing machine, 24 by 32. Its drum turns if you swap two frames. Without its `foot` it leans. */
export function paintWasher({ hasFoot = true, frame = 0, isOn = false }: { hasFoot?: boolean, frame?: number, isOn?: boolean } = {}) {
  return picture(24, 32, (brush) => {
    shade(brush, 1, 28, 22, 4)
    for (const foot of hasFoot ? [2, 18] : [2])
      box(brush, PLUM, foot, 28, 4, 3)
    if (!hasFoot)
      box(brush, CREAM, 17, 28, 6, 1)
    outlined(brush, WHITE.main, 0, 0, 24, 29)
    box(brush, WHITE.light, 1, 1, 22, 4)
    box(brush, WHITE.shade, 1, 5, 22, 1)
    box(brush, WHITE.shade, 1, 26, 22, 2)
    outlined(brush, WHITE.shade, 2, 7, 8, 3)
    box(brush, isOn ? '#5BE0A0' : WHITE.dark, 17, 7, 2, 2)
    box(brush, tones('coral').main, 20, 7, 2, 2)
    roundThing(brush, STEEL.main, 4, 10, 16, 16)
    roundThing(brush, '#4A6C93', 6, 12, 12, 12)
    // Somebody's washing.
    const heaps = frame % 2 === 0 ? [[8, 18, CREAM], [12, 19, tones('coral').main]] : [[9, 17, tones('coral').main], [12, 15, CREAM]]
    for (const [x, y, colour] of heaps as [number, number, string][])
      box(brush, colour, x, y, 4, 3)
    box(brush, '#A9D6E8', 9, 14, 3, 1)
    box(brush, '#A9D6E8', 8, 15, 1, 2)
  })
}

/** A towel over a rail, 18 by 20, for the wall. */
export function paintTowel({ tone = 'coral', stripe = CREAM }: { tone?: Tone, stripe?: string } = {}) {
  return picture(18, 20, (brush) => {
    outlined(brush, STEEL.main, 0, 1, 18, 4)
    outlined(brush, tones(tone).main, 2, 0, 14, 20)
    box(brush, tones(tone).light, 3, 1, 12, 2)
    box(brush, stripe, 3, 13, 12, 1)
    box(brush, stripe, 3, 15, 12, 1)
    box(brush, tones(tone).shade, 14, 2, 1, 17)
  })
}

/** A laundry basket, 18 by 20, with a sock out of it. With only one thing in it, that is a towel, over the edge to dry. */
export function paintLaundry({ tone = 'honey', isFull = true }: { tone?: Tone, isFull?: boolean } = {}) {
  return picture(18, 20, (brush) => {
    const cane = tones(tone)
    shade(brush, 1, 17, 16, 3)
    if (isFull) {
      outlined(brush, CREAM, 4, 0, 9, 7)
      outlined(brush, tones('blue').main, 9, 1, 6, 6)
    }
    outlined(brush, cane.main, 0, 4, 18, 15)
    box(brush, cane.light, 1, 5, 16, 2)
    for (let row = 8; row < 17; row += 3) {
      for (let weave = 1 + (row % 2); weave < 17; weave += 3)
        box(brush, cane.shade, weave, row, 2, 1)
    }
    if (isFull) {
      box(brush, CREAM, 3, 5, 3, 7)
      box(brush, tones('coral').main, 3, 11, 3, 1)
      return
    }
    // You can see the bottom of it.
    box(brush, cane.dark, 2, 5, 14, 2)
    outlined(brush, tones('coral').main, 6, 4, 9, 11)
    box(brush, tones('coral').light, 7, 5, 7, 2)
    box(brush, CREAM, 7, 11, 7, 1)
  })
}
