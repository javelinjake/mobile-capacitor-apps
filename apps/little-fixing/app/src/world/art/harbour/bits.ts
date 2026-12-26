import { areGeraniumsOut } from '../kit/months'
import { bareEarth } from '../kit/nature'
import { line, oval, roundThing } from '../kit/shapes'
import { paintBicycle } from '../kit/street-things'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, stamp, TEAL, YELLOW } from '../paint'

/** Small things round the harbour: what lies about on the far pavement, and what lives out on the water. */

/** A buoy that has retired, lying on its side, 34 by 24. */
export function paintOldBuoy() {
  return picture(34, 24, (brush) => {
    shade(brush, 1, 20, 32, 4)
    // The top of it, with the cage the lamp was in.
    outlined(brush, '#33456E', 22, 6, 11, 11)
    for (const bar of [24, 27, 30])
      box(brush, '#6F8FCB', bar, 7, 1, 9)
    roundThing(brush, '#FFE9A8', 29, 8, 5, 7)
    roundThing(brush, CORAL, 0, 1, 25, 21)
    box(brush, '#FF9A86', 5, 3, 9, 2)
    box(brush, '#B23F3A', 6, 17, 13, 3)
    box(brush, CREAM, 10, 2, 5, 19)
    box(brush, '#D8C9AC', 10, 15, 5, 5)
    // Weed it has never got round to, and one barnacle.
    for (const [x, tall] of [[2, 4], [4, 6], [6, 3]] as const)
      box(brush, '#4A6E62', x, 20 - tall, 2, tall)
    box(brush, '#E9E2EC', 19, 7, 2, 2)
  })
}

/** Geraniums in a rowing boat, 48 by 25. */
export function paintFlowerBoat() {
  return picture(48, 25, (brush) => {
    shade(brush, 3, 21, 42, 4)
    for (let row = 0; row < 12; row++) {
      const inset = Math.floor(row / 3) + (row > 8 ? row - 8 : 0)
      box(brush, PLUM, inset, 11 + row, 48 - inset * 2, 1)
      if (row > 0 && row < 11)
        box(brush, row < 3 ? CREAM : row < 8 ? '#4F6FD0' : '#33459A', inset + 1, 11 + row, 46 - inset * 2, 1)
    }
    if (!areGeraniumsOut())
      return bareEarth(brush, 2, 9, 44)
    for (let clump = 0; clump < 9; clump++) {
      const x = 3 + clump * 5
      const y = 5 + Math.floor(scatter(clump, 2, 511) * 3)
      box(brush, PLUM, x - 1, y - 1, 7, 9)
      box(brush, '#2F8A57', x, y, 5, 7)
      box(brush, '#5FB36A', x, y, 3, 2)
    }
    for (let bloom = 0; bloom < 12; bloom++) {
      const x = 3 + bloom * 4 - (bloom > 10 ? 2 : 0)
      const y = 2 + Math.floor(scatter(bloom, 3, 512) * 5)
      box(brush, bloom % 3 === 0 ? '#FFB3A6' : bloom % 3 === 1 ? CORAL : '#C2406B', x, y, 3, 3)
      box(brush, '#FFF3DC', x + 1, y + 1, 1, 1)
    }
  })
}

/** Kit's bicycle, 34 by 25, with a very small bag on the back and a timetable sticking out of it. */
export function paintPackedBicycle() {
  return picture(34, 25, (brush) => {
    brush.drawImage(paintBicycle(TEAL), 2, 2)
    outlined(brush, '#FFFFFF', 6, 0, 5, 6)
    box(brush, CORAL, 7, 2, 3, 1)
    outlined(brush, '#8A5A3C', 0, 3, 12, 8)
    box(brush, '#B97A55', 1, 4, 10, 2)
    box(brush, YELLOW, 5, 6, 2, 2)
  })
}

const CORMORANT = {
  folded: ['.....KKK...', '....KDDKYY.', '....KDDK...', '....KDK....', '...KDDK....', '..KDDDDK...', '..KDGDDK...', '..KDGDDK...', '..KDGDDK...', '...KDDK....', '...KDK.....', '....Y.Y....'],
  drying: ['.....KKK...', '....KDDKYY.', 'KKK.KDDK.KK', 'KDDKKDKKDDK', 'KGDDDDDDDGK', 'KGDDDDDDDGK', '.KGDDDDDGK.', '.KGKDDDKGK.', '..KKDDDKK..', '...KDDK....', '...KDK.....', '....Y.Y....'],
}
/** A rock with somebody on it, holding his wings out like washing, 34 by 26. */
export function paintCormorant(look: keyof typeof CORMORANT) {
  return picture(34, 27, (brush) => {
    for (let row = 0; row < 11; row++) {
      const half = 6 + row
      box(brush, PLUM, 17 - half, 14 + row, half * 2, 1)
      box(brush, row < 4 ? '#8E86A0' : '#6E6782', 18 - half, 14 + row, half * 2 - 2, 1)
      box(brush, '#554E68', 17 + Math.floor(half * 0.4), 14 + row, Math.ceil(half * 0.6) - 1, 1)
    }
    for (const [x, wide] of [[14, 6], [9, 4]] as const)
      box(brush, '#E9E2EC', x, 15, wide, 1)
    box(brush, '#D8F3F8', 0, 25, 34, 1)
    box(brush, '#8CC6E2', 4, 26, 26, 1)
    stamp(brush, CORMORANT[look], { K: PLUM, D: '#33456E', G: '#4F6FA8', Y: YELLOW }, 11, 3)
  })
}

/** The buoy that says where the way in is, 20 by 32. */
export function paintBuoy() {
  return picture(20, 33, (brush) => {
    for (const x of [6, 13])
      line(brush, PLUM, x, 22, x > 9 ? 11 : 8, 7, 2)
    outlined(brush, '#33456E', 6, 13, 8, 4)
    outlined(brush, '#33456E', 6, 1, 8, 8)
    box(brush, '#C64A40', 8, 3, 4, 4)
    roundThing(brush, CORAL, 1, 18, 18, 13)
    box(brush, '#FF9A86', 4, 20, 6, 2)
    box(brush, CREAM, 2, 24, 16, 3)
    box(brush, '#D8F3F8', 0, 30, 20, 1)
    box(brush, '#8CC6E2', 3, 32, 14, 1)
  })
}

/** Its lamp, and the lamp again in the water. */
export function paintBuoyLit() {
  return picture(20, 48, (brush) => {
    box(brush, '#FF9A86', 7, 2, 6, 6)
    box(brush, '#FFE9E0', 8, 3, 3, 3)
    for (let row = 0; row < 7; row++)
      box(brush, '#FF9A86', 7 + (row % 2) * 2 - Math.floor(row / 4), 34 + row * 2, 6 - Math.floor(row / 2), 1)
  })
}

/** Somebody's head, watching you, and then only the ring where it was: 20 by 14. */
export function paintSeal(look: 'up' | 'blinking' | 'ring') {
  return picture(20, 14, (brush) => {
    box(brush, '#D8F3F8', 1, 11, 18, 1)
    box(brush, '#8CC6E2', 4, 13, 12, 1)
    if (look === 'ring')
      return
    roundThing(brush, '#7A7690', 4, 0, 12, 13)
    box(brush, '#9C98B2', 6, 1, 5, 2)
    box(brush, '#B9B5CA', 7, 6, 6, 4)
    box(brush, PLUM, 9, 6, 2, 1)
    for (const x of [6, 12])
      box(brush, PLUM, x, look === 'up' ? 4 : 5, 2, look === 'up' ? 2 : 1)
    box(brush, '#D8F3F8', 3, 11, 14, 1)
  })
}

/** The moon, lying on the water in bits. You never see the real one: you are always looking down. 40 by 44. */
export function paintMoonOnWater(frame: number) {
  return picture(44, 46, (brush) => {
    for (let row = 0; row < 22; row++) {
      const across = Math.sqrt(Math.max(0, 1 - ((row - 8) / 9) ** 2))
      const wide = row < 17 ? Math.round(26 * across * (0.72 + scatter(row, frame, 521) * 0.28)) : 10 - Math.floor((row - 16) * 1.4)
      if (wide < 2)
        continue
      const lean = Math.round((scatter(row, frame, 522) - 0.5) * (4 + row / 3))
      box(brush, row < 4 || row > 13 ? '#9FB4E8' : '#E4ECFF', 22 - Math.floor(wide / 2) + lean, row * 2, wide, 1)
      if (row > 2 && row < 13)
        box(brush, '#FFFFFF', 22 - Math.floor(wide / 4) + lean, row * 2, Math.floor(wide / 2), 1)
    }
  })
}

/** The order that shut the harbour at night, with a very firm full stop, 11 by 16. Then the clean square where it was. */
export function paintNotice(isUp: boolean) {
  return picture(11, 16, (brush) => {
    if (!isUp) {
      box(brush, 'rgba(255, 255, 255, 0.55)', 0, 0, 11, 16)
      for (const [x, y] of [[1, 1], [9, 1], [1, 14], [9, 14]] as const)
        box(brush, '#8E8598', x, y, 1, 1)
      return
    }
    outlined(brush, '#FFFFFF', 0, 0, 11, 16)
    box(brush, CORAL, 2, 2, 7, 2)
    for (const row of [6, 8, 10])
      box(brush, '#8E8598', 2, row, row === 10 ? 4 : 7, 1)
    box(brush, PLUM, 7, 11, 2, 2)
  })
}

/** Other boats, a long way out, once there is a light to come home by. One lamp, and its bit of water. */
export function paintFarBoatsLit(width: number, height: number, at: readonly (readonly [number, number])[]) {
  return picture(width, height, (brush) => {
    for (const [x, y] of at) {
      oval(brush, 'rgba(255, 233, 168, 0.25)', x - 4, y - 4, 9, 9)
      box(brush, '#FFF3C4', x - 1, y - 1, 3, 2)
      box(brush, '#FFD98A', x - 2, y + 3, 5, 1)
      box(brush, '#FFD98A', x - 1, y + 5, 3, 1)
    }
  })
}
