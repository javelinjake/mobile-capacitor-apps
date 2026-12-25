import type { Brush } from '../paint'
import { write, writeMiddle } from '../kit/letters'
import { line, roundThing, within } from '../kit/shapes'
import { bulbs } from '../kit/signs'
import { box, CORAL, CREAM, mirrored, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from '../paint'
import { paintVisitor } from '../people'

/** The dodgems: a dark floor with a soft edge, a sign with bulbs on, and four cars. */

export const RINK = { x: 624, y: 98, width: 144, height: 78 }

/** The floor, and the edge round three sides of it. Painted on to the ground. */
export function rink(brush: Brush) {
  const { x, y, width, height } = RINK
  outlined(brush, '#565A78', x, y, width, height)
  within(brush, x + 1, y + 1, width - 2, height - 2, () => {
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 9; column++) {
        box(brush, (row + column) % 2 === 0 ? '#5E6282' : '#565A78', x + column * 16, y + row * 16, 16, 16)
        box(brush, '#6C7093', x + column * 16 + 2, y + row * 16 + 2, 1, 1)
        box(brush, '#6C7093', x + column * 16 + 13, y + row * 16 + 13, 1, 1)
      }
    }
    // Where they have been round, and where they have stopped.
    for (let skid = 0; skid < 12; skid++) {
      const left = x + 10 + Math.floor(scatter(skid, 1, 611) * 110)
      const top = y + 14 + Math.floor(scatter(skid, 2, 611) * 52)
      line(brush, '#474B66', left, top, left + 8 + Math.floor(scatter(skid, 3, 611) * 12), top + Math.floor(scatter(skid, 4, 611) * 7) - 3)
    }
  })
  bumper(brush, x, y, width)
  for (const side of [x, x + width - 6]) {
    for (let block = 0; block * 8 < height - 8; block++)
      box(brush, block % 2 === 0 ? CORAL : CREAM, side + 1, y + block * 8, 4, 8)
    box(brush, PLUM, side + 5, y + 6, 1, height - 10)
    box(brush, PLUM, side, y + 1, 1, height - 4)
  }
}

function bumper(brush: Brush, x: number, y: number, width: number) {
  outlined(brush, CREAM, x, y, width, 8)
  for (let block = 0; block * 12 < width - 2; block += 2)
    box(brush, CORAL, x + 1 + block * 12, y + 1, Math.min(12, width - 2 - block * 12), 6)
  box(brush, 'rgba(255, 255, 255, 0.4)', x + 1, y + 1, width - 2, 1)
  box(brush, 'rgba(32, 18, 58, 0.24)', x + 1, y + 5, width - 2, 2)
}

/** The edge along the front, which the cars go behind. */
export function paintNearBumper() {
  return picture(RINK.width, 10, (brush) => {
    bumper(brush, 0, 0, RINK.width)
    shade(brush, 0, 8, RINK.width, 2, 0.26)
  })
}

const SIGN = { width: 148, height: 50 }
/** Over the back of it. Two frames. */
export function paintDodgemsSign(frame: number) {
  return picture(SIGN.width, SIGN.height, (brush) => {
    for (const x of [6, 136])
      pole(brush, x)
    outlined(brush, '#4F6FD0', 14, 2, 120, 24)
    box(brush, '#7F97F2', 15, 3, 118, 1)
    box(brush, '#33456E', 15, 23, 118, 2)
    box(brush, '#2A1F3D', 20, 8, 108, 12)
    writeMiddle(brush, 'd o d g e m s', 20, 12, 108, '#FFE08A')
    bulbs(brush, 19, 5, 112, frame)
    bulbs(brush, 19, 21, 112, frame + 1)
  })
}

export function paintDodgemsSignLit(frame: number) {
  return picture(SIGN.width, SIGN.height, (brush) => {
    writeMiddle(brush, 'd o d g e m s', 20, 12, 108, '#FFF3C4')
    bulbs(brush, 19, 5, 112, frame, true)
    bulbs(brush, 19, 21, 112, frame + 1, true)
    for (const x of [6, 136])
      box(brush, '#FFF3C4', x + 1, 3, 4, 4)
  })
}

function pole(brush: Brush, x: number) {
  outlined(brush, '#FFF3DC', x, 6, 6, 44)
  for (let band = 10; band < 46; band += 10)
    box(brush, CORAL, x + 1, band, 4, 5)
  roundThing(brush, YELLOW, x - 1, 0, 8, 8)
}

export type Car = 'seven' | 'teal' | 'blue'
const PAINT: Record<Car, { body: string, light: string, dark: string, number: string, driver: number }> = {
  seven: { body: YELLOW, light: '#FFE08A', dark: '#C98622', number: '7', driver: 4 },
  teal: { body: TEAL, light: '#48BDAA', dark: '#1E7470', number: '2', driver: 0 },
  blue: { body: '#6F86E0', light: '#A3B4F4', dark: '#4656B0', number: '4', driver: 2 },
}

/** 34 by 44: the car, the pole up to where the sparks are, and whoever is driving. Facing right, unless you say. */
export function paintDodgem(which: Car, { isLeft = false, isDriven = true, isWhole = true, hasSpark = false } = {}) {
  const { body, light, dark, number, driver } = PAINT[which]
  const facing = picture(34, 46, (brush) => {
    shade(brush, 1, 41, 32, 5, 0.3)
    // The pole at the back of it.
    box(brush, PLUM, 5, 4, 3, 26)
    box(brush, '#C9CED8', 6, 4, 1, 26)
    if (hasSpark) {
      box(brush, '#FFFFFF', 5, 1, 3, 3)
      box(brush, '#FFE08A', 3, 3, 1, 1)
      box(brush, '#FFE08A', 9, 2, 2, 1)
    }
    if (isDriven)
      brush.drawImage(paintVisitor(driver).right.stand, 0, 0, 14, 16, 9, 13, 14, 16)
    // The rubber all round, then the car sitting in it.
    outlined(brush, '#3A3458', 0, 31, 34, 13)
    box(brush, '#5A5280', 1, 32, 32, 3)
    outlined(brush, body, 3, 26, 28, 13)
    box(brush, light, 4, 27, 26, 2)
    box(brush, dark, 4, 35, 26, 3)
    if (!isDriven) {
      box(brush, PLUM, 9, 25, 14, 4)
      box(brush, '#7A4A33', 10, 26, 12, 2)
    }
    // Her nose, a lamp, and the wheel.
    outlined(brush, body, 22, 22, 10, 14)
    box(brush, light, 23, 23, 8, 2)
    roundThing(brush, '#FFF3C4', 27, 27, 5, 6)
    line(brush, PLUM, 21, 20, 24, 24, 2)
    if (!isWhole) {
      // One corner is only metal, with a bolt sticking out of it.
      brush.clearRect(22, 34, 12, 10)
      shade(brush, 22, 41, 11, 5, 0.3)
      outlined(brush, '#A9B4C2', 21, 33, 9, 8)
      box(brush, '#E4EAF0', 22, 34, 7, 1)
      box(brush, '#6E7A93', 22, 38, 7, 2)
      box(brush, PLUM, 24, 35, 3, 3)
      box(brush, '#EE7F3B', 25, 36, 1, 1)
      box(brush, '#A9B4C2', 30, 36, 3, 2)
      box(brush, PLUM, 30, 38, 3, 1)
    }
  })
  return picture(34, 46, (brush) => {
    brush.drawImage(isLeft ? mirrored(facing) : facing, 0, 0)
    outlined(brush, '#FFFDF4', isLeft ? 16 : 9, 30, 9, 9)
    write(brush, number, isLeft ? 19 : 12, 32, PLUM)
  })
}

/** When she hits something: 15 by 15. */
export function paintBump() {
  return picture(15, 15, (brush) => {
    for (const [x, y, wide, tall] of [[6, 0, 3, 4], [6, 11, 3, 4], [0, 6, 4, 3], [11, 6, 4, 3], [2, 2, 3, 3], [10, 2, 3, 3], [2, 10, 3, 3], [10, 10, 3, 3]] as const)
      box(brush, '#FFE08A', x, y, wide, tall)
    box(brush, '#FFFFFF', 5, 5, 5, 5)
  })
}
