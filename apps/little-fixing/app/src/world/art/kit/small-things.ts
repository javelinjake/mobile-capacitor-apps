import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'
import { PLASTICS, tones } from './colours'
import { line, oval, roundThing } from './shapes'

/** Things that stand on other things, and things that stand on the floor. What stands on a table has no shadow. Feet on the bottom row. */

/** A wireless with a cloth front, 20 by 15. Without its knob there is only the shaft. */
export function paintRadio({ tone = 'chestnut', hasKnob = true }: { tone?: Tone, hasKnob?: boolean } = {}) {
  return picture(20, 15, (brush) => {
    const wood = tones(tone)
    line(brush, PLUM, 15, 0, 13, 4)
    outlined(brush, wood.main, 0, 3, 20, 12)
    box(brush, wood.light, 1, 4, 18, 1)
    box(brush, wood.dark, 1, 13, 18, 1)
    box(brush, '#E9D9B4', 2, 6, 9, 6)
    for (let row = 6; row < 12; row += 2)
      box(brush, '#C9B78E', 2, row, 9, 1)
    box(brush, '#FFE9A8', 12, 6, 6, 2)
    box(brush, CORAL, 14, 6, 1, 2)
    box(brush, PLUM, 12, 9, 2, 2)
    if (hasKnob) {
      box(brush, PLUM, 14, 8, 5, 5)
      box(brush, tones('brass').light, 15, 9, 3, 3)
      box(brush, tones('brass').shade, 16, 10, 2, 2)
    }
    else {
      box(brush, '#C9CED8', 16, 10, 1, 2)
    }
  })
}

/** A television with legs and an aerial, 28 by 32. Two frames of the cricket when it is on. */
export function paintTelevision({ isOn = false, frame = 0, tone = 'chestnut' }: { isOn?: boolean, frame?: number, tone?: Tone } = {}) {
  return picture(28, 32, (brush) => {
    const wood = tones(tone)
    shade(brush, 2, 28, 24, 4)
    line(brush, PLUM, 13, 6, 7, 0)
    line(brush, PLUM, 14, 6, 20, 0)
    for (const leg of [4, 20])
      outlined(brush, wood.dark, leg, 24, 4, 7)
    outlined(brush, wood.main, 0, 6, 28, 20)
    box(brush, wood.light, 1, 7, 26, 2)
    outlined(brush, isOn ? '#8FD6B4' : '#4A5872', 2, 9, 18, 14)
    if (isOn) {
      box(brush, '#BFE6F7', 3, 10, 16, 5)
      box(brush, '#E9D9A8', 9, 16, 4, 6)
      box(brush, CREAM, frame % 2 === 0 ? 5 : 7, 14, 2, 4)
      box(brush, CREAM, 15, 15, 2, 4)
      box(brush, CORAL, frame % 2 === 0 ? 11 : 13, frame % 2 === 0 ? 17 : 13, 1, 1)
    }
    else {
      box(brush, '#6B7A96', 4, 11, 5, 2)
      box(brush, '#6B7A96', 4, 13, 2, 2)
    }
    for (const knob of [11, 15])
      box(brush, '#FFE08A', 22, knob, 3, 2)
    box(brush, wood.dark, 22, 19, 4, 4)
  })
}

/** Mrs Lall's music box, 18 by 15, lid up. Wound, a tiny dancer turns in two frames. */
export function paintMusicBox({ hasKey = true, frame = 0 }: { hasKey?: boolean, frame?: number } = {}) {
  return picture(18, 15, (brush) => {
    outlined(brush, '#75273F', 1, 0, 14, 9)
    box(brush, '#CE5C64', 2, 1, 12, 7)
    outlined(brush, '#7A4A33', 0, 7, 16, 8)
    box(brush, '#9C6242', 1, 8, 14, 1)
    box(brush, YELLOW, 2, 11, 12, 1)
    box(brush, YELLOW, 7, 10, 2, 3)
    if (hasKey) {
      box(brush, CREAM, 7, 2, 2, 3)
      box(brush, '#F6A8C6', frame % 2 === 0 ? 6 : 7, 5, 3, 2)
      outlined(brush, YELLOW, 14, 9, 4, 5)
    }
  })
}

/** A plant in a pot, 16 to 18 wide. */
export function paintHousePlant(kind: 'fern' | 'tall' | 'cactus' = 'fern', pot: Tone = 'coral') {
  const { light, main, shade: dark } = tones(pot)
  const size = { fern: [18, 22], tall: [18, 34], cactus: [14, 18] }[kind] as [number, number]
  return picture(...size, (brush) => {
    const [wide, tall] = size
    const middle = wide / 2
    shade(brush, middle - 7, tall - 3, 14, 3)
    if (kind === 'fern') {
      // Fronds that go up and fall over.
      for (const [toX, toY, colour] of [[1, 9, '#2F8A57'], [16, 9, '#2F8A57'], [3, 4, '#48B06E'], [14, 3, '#48B06E'], [6, 1, '#48B06E'], [11, 1, '#2F8A57']] as const) {
        line(brush, PLUM, 8, 13, toX - 1, toY - 1, 4)
        line(brush, colour, 8, 13, toX, toY, 2)
        box(brush, '#7FD48E', toX, toY, 2, 1)
      }
    }
    if (kind === 'tall') {
      box(brush, PLUM, 7, 12, 4, 14)
      box(brush, '#8A5A3C', 8, 12, 2, 14)
      for (const [x, y] of [[0, 9], [10, 7], [3, 1], [9, 0], [5, 6]] as const) {
        outlined(brush, y < 5 ? '#48B06E' : '#2F8A57', x, y, 8, 7)
        box(brush, '#7FD48E', x + 1, y + 1, 4, 1)
        box(brush, '#1F6B45', x + 3, y + 5, 4, 1)
      }
    }
    if (kind === 'cactus') {
      outlined(brush, '#48B06E', 5, 0, 5, 12)
      outlined(brush, '#48B06E', 1, 4, 5, 5)
      outlined(brush, '#48B06E', 9, 3, 5, 5)
      box(brush, '#48B06E', 5, 6, 1, 2)
      box(brush, '#48B06E', 9, 5, 1, 2)
      box(brush, '#7FD48E', 6, 1, 1, 10)
      box(brush, '#F093B4', 6, 0, 3, 2)
    }
    outlined(brush, main, middle - 5, tall - 11, 10, 10)
    box(brush, light, middle - 4, tall - 10, 8, 2)
    box(brush, dark, middle - 4, tall - 5, 8, 3)
  })
}

/** Flowers in a jar, 10 by 14. */
export function paintPosy({ petals = [CORAL, '#FFE08A', '#F093B4'] }: { petals?: readonly string[] } = {}) {
  return picture(10, 14, (brush) => {
    for (const [x, y, petal] of [[1, 2, 0], [4, 0, 1], [6, 3, 2]] as const) {
      box(brush, '#2F8A57', x + 1, y + 3, 1, 6)
      box(brush, PLUM, x - 1, y - 1, 5, 5)
      box(brush, petals[petal % petals.length]!, x, y, 3, 3)
      box(brush, CREAM, x + 1, y + 1, 1, 1)
    }
    outlined(brush, '#A9D6E8', 2, 7, 6, 7)
    box(brush, '#E6F6FC', 3, 8, 1, 5)
  })
}

/** A cardboard box, 20 by 18 unless you say, and 2 of shadow: the owner's own. */
export function paintBox({ wide = 20, tall = 18 }: { wide?: number, tall?: number } = {}) {
  return picture(wide, tall + 2, (brush) => {
    const front = Math.round(tall * 0.42)
    const middle = Math.floor(wide / 2) - 2
    shade(brush, 1, tall - 1, wide - 2, 3)
    cardboard(brush, 0, 0, wide, tall)
    box(brush, '#FBE9C8', middle, 1, 4, front - 1)
    box(brush, '#E8D2A4', middle, front, 4, 3)
  })
}

/** The same box open, 28 by 25: its flaps out and nothing in it but paper. `wide` and `tall` are the box, and the flaps add 8 across and 5 up. */
export function paintOpenBox({ wide = 20, tall = 18 }: { wide?: number, tall?: number } = {}) {
  return picture(wide + 8, tall + 7, (brush) => {
    const front = Math.round(tall * 0.42)
    shade(brush, 5, tall + 4, wide - 2, 3)
    outlined(brush, '#F0C998', 5, 0, wide - 2, 8)
    cardboard(brush, 4, 5, wide, tall)
    box(brush, '#6E4530', 6, 6, wide - 4, front - 2)
    for (const [x, y] of [[8, 9], [13, 8], [17, 10]] as const)
      box(brush, CREAM, x, y, 4, 2)
    // The two flaps at the sides lean out.
    for (let slice = 0; slice < 5; slice++) {
      for (const x of [4 - slice, wide + 3 + slice]) {
        box(brush, PLUM, x, 5 + slice, 1, front)
        box(brush, slice < 4 ? '#F0C998' : PLUM, x, 6 + slice, 1, front - 2)
      }
    }
  })
}

function cardboard(brush: Brush, x: number, y: number, wide: number, tall: number) {
  const front = Math.round(tall * 0.42)
  outlined(brush, '#E2B07A', x, y, wide, tall)
  box(brush, '#F0C998', x + 1, y + 1, wide - 2, 1)
  box(brush, '#B9834C', x + 1, y + front, wide - 2, tall - front - 1)
  box(brush, '#9A6A3A', x + 1, y + tall - 3, wide - 2, 2)
}

/** Two boxes, one on the other, 20 by 31, as in your shop. */
export function paintBoxes() {
  return picture(20, 31, (brush) => {
    brush.drawImage(paintBox({ wide: 20, tall: 18 }), 0, 11)
    brush.drawImage(paintBox({ wide: 16, tall: 14 }), 2, 0)
  })
}

/** Something wrapped in brown paper and string, 16 by 13, ready to post. */
export function paintParcelPacked({ string = CORAL, label = true }: { string?: string, label?: boolean } = {}) {
  return picture(16, 13, (brush) => {
    outlined(brush, '#D2A46C', 0, 0, 16, 13)
    box(brush, '#E9C78F', 1, 1, 14, 3)
    box(brush, '#A87B48', 1, 10, 14, 2)
    box(brush, string, 4, 1, 1, 11)
    box(brush, string, 1, 5, 14, 1)
    if (label) {
      box(brush, CREAM, 7, 7, 6, 3)
      box(brush, '#8A5A3C', 8, 8, 4, 1)
    }
  })
}

const CRATE = tones('honey')

/** A wooden crate, 20 by 20. `full` fills it: a colour for each apple, buoy or cabbage, four across. */
export function paintCrate({ full }: { full?: readonly string[] } = {}) {
  return picture(20, 20, (brush) => {
    shade(brush, 1, 17, 18, 3)
    outlined(brush, CRATE.dark, 0, 1, 20, 9)
    full?.forEach((colour, thing) => {
      roundThing(brush, colour, 1 + (thing % 4) * 4, thing < 4 ? 2 - (thing % 2) * 2 : 4, 7, 7)
    })
    outlined(brush, CRATE.main, 0, 7, 20, 12)
    for (const slat of [8, 12, 16]) {
      box(brush, CRATE.light, 1, slat, 18, 1)
      box(brush, CRATE.dark, 1, slat + 3, 18, 1)
    }
    for (const post of [2, 16])
      box(brush, CRATE.shade, post, 8, 2, 10)
  })
}

export type Plastic = keyof typeof PLASTICS

/** A spool of plastic lying on its side as the shelf in your room has them, 8 by 10. */
export function paintSpool(plastic: Plastic) {
  const [light, main] = PLASTICS[plastic]
  return picture(8, 10, (brush) => {
    outlined(brush, main, 0, 0, 8, 10)
    box(brush, light, 2, 1, 4, 8)
    box(brush, PLUM, 3, 4, 2, 3)
  })
}

/** Spools standing in a stack, 16 wide, 9 for each and 4 more. The first is at the bottom. */
export function paintSpools(plastics: readonly Plastic[] = ['ASA', 'TPU', 'PETG', 'PLA', 'Nylon']) {
  const tall = plastics.length * 9 + 4
  return picture(16, tall, (brush) => {
    shade(brush, 0, tall - 3, 16, 3)
    plastics.forEach((plastic, index) => {
      const [light, main] = PLASTICS[plastic]
      const y = tall - 12 - index * 9
      outlined(brush, '#4A4270', 0, y + 7, 16, 4)
      box(brush, PLUM, 1, y + 2, 14, 6)
      box(brush, main, 2, y + 2, 12, 5)
      box(brush, light, 3, y + 2, 4, 5)
      box(brush, 'rgba(32, 18, 58, 0.22)', 2, y + 4, 12, 1)
      outlined(brush, '#4A4270', 0, y - 1, 16, 4)
      box(brush, '#7D74A8', 1, y, 14, 1)
    })
    oval(brush, PLUM, 6, tall - 12 - plastics.length * 9 + 9, 4, 1)
  })
}
