import type { Tone } from '../kit/colours'
import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { switchboard } from '../kit/machines'
import { roundThing } from '../kit/shapes'
import { box, outlined, picture, PLUM } from '../paint'

/** Lamps on long flexes, the glow of the printers, and a ladder: what lights the works, and how you get up to it. */

const FLEX = 30

/** An enamel lamp from the roof, 22 by 48. Its flex goes up into the dark. */
export function paintPendant(tone: Tone) {
  const { light, main, shade: dark } = tones(tone)
  return picture(22, FLEX + 18, (brush) => {
    for (let row = 0; row < FLEX; row++) {
      brush.globalAlpha = Math.min(1, (row + 1) / FLEX)
      box(brush, PLUM, 10, row, 2, 1)
    }
    brush.globalAlpha = 1
    outlined(brush, main, 8, FLEX, 6, 6)
    outlined(brush, main, 4, FLEX + 4, 14, 7)
    outlined(brush, main, 0, FLEX + 9, 22, 6)
    box(brush, main, 5, FLEX + 5, 12, 7)
    box(brush, light, 6, FLEX + 5, 3, 5)
    box(brush, light, 2, FLEX + 10, 5, 2)
    box(brush, dark, 1, FLEX + 13, 20, 1)
    box(brush, '#FFF3DC', 7, FLEX + 14, 8, 3)
  })
}

/** Its bulb, for the lit layer, at the same place. */
export function paintPendantLit() {
  return picture(22, FLEX + 18, (brush) => {
    box(brush, '#FFE9A8', 5, FLEX + 14, 12, 2)
    box(brush, '#FFFBE8', 7, FLEX + 14, 8, 4)
    box(brush, 'rgba(255, 233, 168, 0.35)', 3, FLEX + 17, 16, 1)
  })
}

/** What shows of a printer in the dark: the inside of it, and the light on the front. The same size as the printer. */
export function paintHum(kind: string) {
  const isLarge = kind === 'large'
  return picture(isLarge ? 42 : 26, isLarge ? 46 : 34, (brush) => {
    if (isLarge) {
      box(brush, 'rgba(127, 214, 226, 0.26)', 5, 5, 32, 24)
      box(brush, 'rgba(255, 224, 138, 0.75)', 4, 30, 34, 2)
      box(brush, '#5BE0A0', 33, 39, 4, 3)
      box(brush, '#9FE8D8', 6, 40, 9, 1)
      return
    }
    box(brush, 'rgba(173, 160, 255, 0.24)', 4, 4, 18, 16)
    box(brush, 'rgba(255, 224, 138, 0.75)', 3, 20, 20, 2)
    box(brush, '#5BE0A0', 19, 28, 3, 2)
    box(brush, '#9FE8D8', 5, 29, 5, 1)
  })
}

/** Up to the skylight. 16 by 66. */
export function paintLadder() {
  const wood = tones('honey')
  return picture(16, 68, (brush) => {
    for (let rung = 5; rung < 62; rung += 7) {
      box(brush, PLUM, 2, rung, 12, 4)
      box(brush, wood.light, 3, rung + 1, 10, 1)
      box(brush, wood.main, 3, rung + 2, 10, 1)
    }
    for (const side of [0, 12]) {
      outlined(brush, wood.main, side, 0, 4, 67)
      box(brush, wood.light, side + 1, 1, 1, 64)
    }
  })
}

/** A tube on the wall with the light on, `wide` across. */
export function paintTube(wide: number) {
  return picture(wide, 6, (brush) => {
    box(brush, 'rgba(214, 236, 255, 0.5)', 0, 1, wide, 5)
    box(brush, '#F4FBFF', 3, 3, wide - 6, 2)
  })
}

/** Light from above in one wide beam, thin as dust. 74 by 170. */
export function paintSkyBeam() {
  return picture(86, 180, (brush) => {
    for (let row = 0; row < 180; row++) {
      brush.globalAlpha = 0.24 * (1 - row / 220)
      box(brush, '#FFF6D2', Math.round(row * 0.13), row, 40 + Math.round(row * 0.12), 1)
    }
  })
}

const REELS = [['#F78E7C', '#E8604E'], ['#48BDAA', '#2B8C7E'], ['#FFE09A', '#F2B53A'], ['#7F97F2', '#4B6BE0'], ['#FFF3DC', '#D8C9AC']] as const

/** A spool standing by each printer on a table, `wide` by 10. */
export function paintSpoolsOut(wide: number, across: number, salt: number) {
  return picture(wide, 10, (brush) => {
    for (let place = 0; place < across; place++)
      reel(brush, Math.round(place * wide / across) + 30, 0, (place + salt) % 5)
  })
}

/** What is kept under the table: a box here, a row of spools there. `wide` by 10, feet at the table's own. */
export function paintSupplies(wide: number, across: number, salt: number) {
  return picture(wide, 10, (brush) => {
    for (let place = 0; place < across; place++) {
      const left = Math.round(place * wide / across)
      if ((place + salt) % 3 === 0) {
        outlined(brush, '#E2B07A', left + 12, 0, 13, 8)
        box(brush, '#B9834C', left + 13, 4, 11, 3)
        continue
      }
      for (let spare = 0; spare < 3; spare++)
        reel(brush, left + 11 + spare * 8, 0, (place * 2 + spare + salt) % 5, 8)
    }
  })
}

/** The big switch, that takes a while to do anything. 26 by 30. */
export const paintSwitches = (isOn: boolean) => picture(26, 30, brush => switchboard(brush, 0, 0, { isOn }))

function reel(brush: Brush, x: number, y: number, colour: number, size = 10) {
  const [light, main] = REELS[colour]!
  outlined(brush, main, x, y, size, size)
  box(brush, light, x + 2, y + 1, size - 4, 1)
  roundThing(brush, '#5A5280', x + size / 2 - 2, y + size / 2 - 2, 4, 4)
}
