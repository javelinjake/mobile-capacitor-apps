import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CREAM, outlined, picture, PLUM, shade } from '../paint'
import { tones } from './colours'
import { oval, roundThing } from './shapes'

/** Tables, chairs and beds. Each is a sprite with its shadow in it, and stands on the bottom row of its picture. */

/** The way whoever sits on it is looking. */
export type Facing = 'up' | 'down' | 'left' | 'right'

export interface TableOptions {
  wide?: number
  /** How much of the top you see, front edge and all. */
  deep?: number
  tone?: Tone
  /** A checked cloth over it. */
  cloth?: Tone
}

/** A table: `wide` by `deep + 11`. 38 by 27 unless you say. What stands on it goes from about 3 down. */
export function paintTable({ wide = 38, deep = 16, tone = 'honey', cloth }: TableOptions = {}) {
  return picture(wide, deep + 11, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, deep + 7, wide - 2, 4)
    for (const leg of wide > 70 ? [3, Math.floor(wide / 2) - 2, wide - 8] : [3, wide - 8])
      outlined(brush, wood.dark, leg, deep - 3, 5, 13)
    top(brush, 0, 0, wide, deep, tone)
    if (cloth)
      tablecloth(brush, wide, deep, cloth)
  })
}

/** The top of anything made of wood: lit along the back edge, and its front edge in shade. */
export function top(brush: Brush, x: number, y: number, wide: number, deep: number, tone: Tone) {
  const { light, main, shade: dark } = tones(tone)
  outlined(brush, main, x, y, wide, deep)
  box(brush, light, x + 1, y + 1, wide - 2, 2)
  box(brush, dark, x + 1, y + deep - 4, wide - 2, 3)
  if (deep <= 10)
    return
  // The grain, now and then.
  for (let grain = x + 5; grain < x + wide - 12; grain += 19)
    box(brush, dark, grain, y + 5 + (grain * 7) % 3, 7, 1)
}

function tablecloth(brush: Brush, wide: number, deep: number, tone: Tone) {
  const { light, main } = tones(tone)
  outlined(brush, CREAM, 0, 0, wide, deep + 3)
  for (let across = 1; across < wide - 1; across += 6)
    box(brush, light, across, 1, Math.min(3, wide - 1 - across), deep + 1)
  for (let down = 2; down < deep - 2; down += 6) {
    box(brush, light, 1, down, wide - 2, 3)
    for (let across = 1; across < wide - 1; across += 6)
      box(brush, main, across, down, Math.min(3, wide - 1 - across), 3)
  }
  // It hangs over the front, and ends in points.
  shade(brush, 1, deep - 3, wide - 2, 5, 0.16)
  for (let point = 3; point < wide - 1; point += 6)
    box(brush, PLUM, point, deep + 1, 2, 1)
}

/** A small round table on one leg, for the café. 28 by 28. */
export function paintRoundTable({ tone = 'cream', leg = 'iron' }: { tone?: Tone, leg?: Tone } = {}) {
  return picture(28, 28, (brush) => {
    const { light, main, shade: dark } = tones(tone)
    const metal = tones(leg)
    shade(brush, 4, 24, 20, 4)
    roundThing(brush, metal.main, 7, 21, 14, 6)
    box(brush, PLUM, 11, 14, 6, 10)
    box(brush, metal.main, 12, 14, 4, 10)
    box(brush, metal.light, 12, 14, 1, 10)
    roundThing(brush, dark, 0, 2, 28, 16)
    roundThing(brush, main, 0, 0, 28, 15)
    oval(brush, light, 3, 2, 18, 7)
    oval(brush, main, 5, 4, 18, 7)
  })
}

/** A plain wooden chair, 14 by 26. Facing up, it is its back you see, so put it below a table; facing down, above one. Left and right are 12 by 26. */
export function paintChair({ facing = 'down', tone = 'chestnut', seat }: { facing?: Facing, tone?: Tone, seat?: Tone } = {}) {
  const wood = tones(tone)
  const cushion = seat ? tones(seat) : wood
  if (facing === 'left' || facing === 'right') {
    return picture(12, 26, (brush) => {
      if (facing === 'left') {
        brush.translate(12, 0)
        brush.scale(-1, 1)
      }
      shade(brush, 0, 23, 12, 3)
      outlined(brush, wood.shade, 8, 15, 3, 10)
      outlined(brush, wood.shade, 0, 13, 4, 12)
      outlined(brush, wood.main, 0, 0, 4, 16)
      box(brush, wood.light, 1, 1, 1, 13)
      outlined(brush, cushion.main, 1, 11, 11, 6)
      box(brush, cushion.light, 2, 12, 9, 1)
      box(brush, wood.shade, 2, 15, 9, 1)
    })
  }
  return picture(14, 26, (brush) => {
    shade(brush, 0, 23, 14, 3)
    for (const leg of [1, 10])
      outlined(brush, wood.shade, leg, 15, 3, 10)
    if (facing === 'up') {
      outlined(brush, cushion.main, 0, 11, 14, 6)
      back(brush, 4, wood)
      box(brush, wood.shade, 1, 17, 12, 1)
      return
    }
    back(brush, 0, wood)
    outlined(brush, cushion.main, 0, 11, 14, 8)
    box(brush, cushion.light, 1, 12, 12, 2)
    box(brush, wood.shade, 1, 16, 12, 2)
  })
}

/** Two posts and three slats, 14 by 15. */
function back(brush: Brush, y: number, wood: { light: string, main: string, shade: string }) {
  outlined(brush, wood.main, 0, y, 14, 15)
  box(brush, wood.light, 1, y + 1, 12, 1)
  for (const gap of [4, 9]) {
    box(brush, PLUM, 3, y + gap, 8, 2)
    box(brush, wood.shade, 3, y + gap + 2, 8, 1)
  }
}

/** A stool, 12 by 18. For a workbench, a tea bar or a worktop. */
export function paintStool({ seat = 'coral', leg = 'steel' }: { seat?: Tone, leg?: Tone } = {}) {
  return picture(12, 18, (brush) => {
    const cloth = tones(seat)
    const metal = tones(leg)
    shade(brush, 0, 15, 12, 3)
    for (const [x, y] of [[1, 6], [8, 6], [4, 7]] as const) {
      outlined(brush, metal.shade, x, y, 3, 11)
      box(brush, metal.main, x + 1, y + 1, 1, 9)
    }
    roundThing(brush, cloth.shade, 0, 1, 12, 8)
    roundThing(brush, cloth.main, 0, 0, 12, 7)
    box(brush, cloth.light, 3, 1, 4, 1)
    box(brush, cloth.light, 2, 2, 2, 1)
  })
}

/** A bench with no back, for a canteen or a changing room. `wide` by 16. */
export function paintBench({ wide = 40, tone = 'honey' }: { wide?: number, tone?: Tone } = {}) {
  return picture(wide, 16, (brush) => {
    shade(brush, 1, 13, wide - 2, 3)
    for (const leg of [3, wide - 7])
      outlined(brush, tones(tone).dark, leg, 5, 4, 10)
    top(brush, 0, 0, wide, 8, tone)
  })
}

/** Something soft to sit on, facing you. One seat is an armchair, 32 by 34; each seat more is 18 wider. `throwOver` is a folded blanket on the arm. */
export function paintSettee({ seats = 1, tone = 'coral', cushion, throwOver }: { seats?: number, tone?: Tone, cushion?: Tone, throwOver?: Tone } = {}) {
  const wide = 14 + seats * 18
  return picture(wide, 34, (brush) => {
    const { light, main, shade: dark, dark: deep } = tones(tone)
    shade(brush, 1, 30, wide - 2, 4)
    for (const foot of [4, wide - 8])
      outlined(brush, '#5B3426', foot, 28, 4, 5)
    // The back, then the seat, then the arms in front of both.
    outlined(brush, main, 3, 0, wide - 6, 24)
    box(brush, light, 5, 1, wide - 10, 2)
    outlined(brush, dark, 4, 23, wide - 8, 8)
    for (let seat = 0; seat < seats; seat++) {
      box(brush, dark, 7 + seat * 18 + 17, 4, 1, 12)
      box(brush, main, 7 + seat * 18, 16, 17, 7)
      box(brush, light, 7 + seat * 18, 16, 17, 2)
      box(brush, deep, 7 + seat * 18 + 17, 16, 1, 8)
      box(brush, dark, 7 + seat * 18 + 8, 8, 1, 1)
    }
    box(brush, deep, 7, 15, wide - 14, 1)
    if (cushion) {
      outlined(brush, tones(cushion).main, wide - 18, 7, 11, 10)
      box(brush, tones(cushion).light, wide - 17, 8, 9, 2)
    }
    for (const arm of [0, wide - 8]) {
      outlined(brush, main, arm, 11, 8, 20)
      box(brush, light, arm + 1, 12, 6, 3)
      box(brush, dark, arm + 1, 16, 6, 14)
      box(brush, main, arm + 2, 17, 4, 12)
    }
    if (throwOver) {
      outlined(brush, tones(throwOver).main, 0, 10, 9, 15)
      box(brush, tones(throwOver).light, 1, 14, 7, 1)
      box(brush, tones(throwOver).light, 1, 18, 7, 1)
      box(brush, tones(throwOver).shade, 1, 22, 7, 2)
    }
  })
}

/** A bed with its head to the back wall, 35 by 53, the same as yours. 52 wide sleeps two. */
export function paintBed({ blanket = 'teal', wood = 'chestnut', wide = 35 }: { blanket?: Tone, wood?: Tone, wide?: number } = {}) {
  return picture(wide, 53, (brush) => {
    const cloth = tones(blanket)
    const frame = tones(wood)
    const inside = wide - 2
    shade(brush, 1, 50, inside, 3)
    outlined(brush, frame.dark, 0, 0, wide, 52)
    box(brush, frame.light, 1, 2, inside, 2)
    box(brush, frame.shade, 1, 4, inside, 6)
    box(brush, '#FFF3DC', 1, 10, inside, 14)
    const pillows = wide > 45 ? [4, Math.floor(wide / 2) + 1] : [4]
    for (const pillow of pillows) {
      const across = wide > 45 ? Math.floor(wide / 2) - 5 : wide - 8
      box(brush, CREAM, pillow, 12, across, 8)
      box(brush, '#E7DCEB', pillow, 20, across, 1)
    }
    box(brush, cloth.main, 1, 24, inside, 20)
    box(brush, cloth.light, 1, 24, inside, 3)
    for (const stripe of [30, 35, 40])
      box(brush, 'rgba(255, 255, 255, 0.4)', 1, stripe, inside, 1)
    box(brush, cloth.shade, 1, 44, inside, 3)
  })
}

/** A desk with a drawer under it, `wide` by 33. 68 wide is the one in your bedroom. */
export function paintDesk({ wide = 52, tone = 'honey' }: { wide?: number, tone?: Tone } = {}) {
  return picture(wide, 33, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, 29, wide - 2, 4)
    for (const leg of [2, wide - 9])
      outlined(brush, wood.dark, leg, 18, 7, 14)
    const drawer = Math.floor(wide / 2) - 10
    outlined(brush, wood.dark, drawer, 18, 20, 12)
    box(brush, wood.shade, drawer + 1, 19, 18, 1)
    box(brush, '#E9B479', drawer + 8, 23, 4, 1)
    top(brush, 0, 0, wide, 21, tone)
  })
}
