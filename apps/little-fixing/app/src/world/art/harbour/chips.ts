import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { door } from '../kit/openings'
import { oval, roundThing } from '../kit/shapes'
import { awning, chimney } from '../kit/signs'
import { box, CORAL, outlined, picture, PLUM, shade, stamp, YELLOW } from '../paint'
import { rope } from './boats'

/** Kit's: a hut on the edge of the quay that does chips, with a queue for them, and a gull. */

/** 88 across and 76 tall: the wall is 80 and starts 4 along. The door is on the first tile and the hatch on the other four. */
export const HUT = { width: 88, height: 76 }

export function paintChipShop() {
  return picture(HUT.width, HUT.height, (brush) => {
    shade(brush, 0, 71, 88, 5, 0.3)
    chimney(brush, 10, 6, '#8E8598')
    roofAndFish(brush)
    boardedWall(brush)
    door(brush, 5, 45, { colour: CORAL, isGlazed: true, trim: '#FFF3DC' })
    hatch(brush)
    awning(brush, 25, 31, 58, YELLOW, 13)
    counter(brush)
  })
}

/** A low tin roof with the sign stood up on it, and a fish on the sign. */
function roofAndFish(brush: Brush) {
  for (let row = 0; row < 12; row++) {
    const inset = Math.max(0, 4 - Math.floor(row / 2))
    box(brush, PLUM, inset, 18 + row, 88 - inset * 2, 1)
    if (row > 0 && row < 11) {
      box(brush, '#4F8FCB', inset + 1, 18 + row, 86 - inset * 2, 1)
      for (let rib = 4; rib < 84; rib += 6)
        box(brush, row < 9 ? '#7FB4E2' : '#33659A', rib, 18 + row, 1, 1)
    }
  }
  box(brush, '#33659A', 1, 27, 86, 2)
  outlined(brush, YELLOW, 32, 10, 46, 15)
  box(brush, '#FFD877', 33, 11, 44, 2)
  box(brush, '#C98622', 33, 22, 44, 2)
  writeMiddle(brush, 'chips', 32, 15, 46, '#5B3426')
  fish(brush, 41, 0)
}

/** 28 by 12, and very pleased about it. */
function fish(brush: Brush, x: number, y: number) {
  oval(brush, PLUM, x, y, 21, 12)
  for (let step = 0; step < 6; step++)
    box(brush, PLUM, x + 18 + step, y + 5 - step, 2, 3 + step * 2)
  oval(brush, '#8FC4E8', x + 1, y + 1, 19, 10)
  oval(brush, '#C9E6F6', x + 3, y + 5, 13, 5)
  for (let step = 0; step < 4; step++)
    box(brush, '#5B94C4', x + 19 + step, y + 5 - step, 1, 2 + step * 2)
  box(brush, '#FFFFFF', x + 4, y + 3, 3, 3)
  box(brush, PLUM, x + 4, y + 4, 2, 2)
  box(brush, PLUM, x + 3, y + 8, 4, 1)
  box(brush, '#5B94C4', x + 11, y + 3, 1, 5)
}

function boardedWall(brush: Brush) {
  box(brush, PLUM, 4, 30, 80, 43)
  for (let board = 0; board < 13; board++) {
    box(brush, board % 2 === 0 ? '#F6F0E2' : '#8FC4E8', 5 + board * 6, 30, 6, 42)
    box(brush, 'rgba(32, 18, 58, 0.12)', 10 + board * 6, 30, 1, 42)
  }
  box(brush, 'rgba(32, 18, 58, 0.2)', 5, 30, 78, 2)
  box(brush, '#5A5468', 5, 67, 78, 5)
}

/** The hatch: the fryer, the shelf, and the light Kit works by. */
function hatch(brush: Brush) {
  outlined(brush, '#33284A', 27, 40, 54, 20)
  box(brush, '#5A3B4C', 28, 41, 52, 17)
  outlined(brush, '#C9D3DF', 58, 47, 18, 11)
  box(brush, '#EEF3F8', 59, 48, 16, 2)
  for (const chip of [60, 63, 66, 69, 72])
    box(brush, YELLOW, chip, 46 - (chip % 2), 2, 3)
  box(brush, '#8A5A3C', 31, 49, 22, 1)
  for (const [x, colour] of [[32, CORAL], [36, '#FFF3DC'], [40, '#5FB36A'], [44, YELLOW], [48, CORAL]] as const)
    box(brush, colour, x, 45, 3, 4)
}

/** The shelf outside, and what is on it. The salt is a sprite of its own. */
function counter(brush: Brush) {
  outlined(brush, '#D69A5E', 24, 57, 61, 7)
  box(brush, '#F0C084', 25, 58, 59, 1)
  box(brush, '#A2683A', 25, 62, 59, 1)
  for (const bracket of [30, 76])
    box(brush, '#7A4A33', bracket, 64, 3, 5)
  // Cones of chips, waiting for somebody.
  for (const x of [58, 66]) {
    for (let row = 0; row < 7; row++)
      box(brush, row === 0 ? PLUM : '#FFFFFF', x + Math.floor(row / 2), 51 + row, 7 - Math.floor(row / 2) * 2, 1)
    for (const [index, chip] of [0, 2, 4].entries())
      box(brush, index % 2 === 0 ? '#FFD877' : YELLOW, x + 1 + chip, 48 - index % 2, 1, 4)
  }
  // The menu, with some of it crossed out.
  outlined(brush, '#33284A', 50, 63, 15, 10)
  box(brush, '#FFF3DC', 52, 65, 9, 1)
  box(brush, '#B9AED0', 52, 67, 11, 1)
  box(brush, CORAL, 51, 69, 12, 1)
}

/** What the hatch looks like after dark, from the hut's top left. */
export function chipShopLit(brush: Brush, x: number, y: number) {
  box(brush, 'rgba(255, 217, 138, 0.75)', x + 28, y + 45, 52, 12)
  box(brush, 'rgba(255, 243, 196, 0.8)', x + 34, y + 45, 40, 5)
  writeMiddle(brush, 'chips', x + 32, y + 15, 46, '#FFF3C4')
}

/** The salt, 13 by 19, as big as a boot. Broken: cling film with a hole in it, beak-sized. Mended: a bright lid, and now and then a shake. */
export function paintSalt(isMended: boolean, isShaking = false) {
  return picture(15, 22, (brush) => {
    const up = isShaking ? 0 : 2
    outlined(brush, '#D3EEF6', 2, 7 + up, 11, 13)
    box(brush, '#FFFFFF', 3, 11 + up, 9, 8)
    box(brush, '#A9C4DC', 11, 8 + up, 1, 11)
    outlined(brush, '#4F6FD0', 4, 12 + up, 7, 6)
    box(brush, '#FFFFFF', 6, 13 + up, 3, 1)
    box(brush, '#FFFFFF', 6, 14 + up, 1, 1)
    box(brush, '#FFFFFF', 6, 15 + up, 3, 1)
    if (isMended) {
      outlined(brush, CORAL, 1, 3 + up, 13, 6)
      outlined(brush, CORAL, 3, up, 9, 5)
      box(brush, '#FFB3A6', 4, 1 + up, 4, 1)
      for (const hole of [5, 7, 9])
        box(brush, PLUM, hole, 2 + up, 1, 1)
      if (isShaking) {
        for (const [x, y] of [[0, 1], [13, 0], [14, 4]] as const)
          box(brush, '#FFFFFF', x, y, 1, 1)
      }
      return
    }
    // Film, held on with a band, and what he did to it.
    box(brush, '#EAF8FA', 3, 5 + up, 9, 4)
    box(brush, PLUM, 3, 5 + up, 9, 1)
    box(brush, '#B9CEE2', 1, 6 + up, 2, 3)
    box(brush, '#B9CEE2', 12, 6 + up, 2, 4)
    box(brush, '#33284A', 6, 6 + up, 4, 2)
    box(brush, CORAL, 2, 9 + up, 11, 1)
  })
}

const GULL = {
  standing: ['....KKK......', '...KWWWK.....', '...KWKWKYY...', '...KWWWYYY...', '..KKWWWK.....', '.KGGGWWWK....', 'KDGGGGWWK....', 'KKDGGWWWK....', '..KKWWWK.....', '....Y.Y......', '....YYYY.....'],
  looking: ['.....KKK.....', '....KWWWK....', '..YYKWKWK....', '..YYYWWWK....', '....KWWWKK...', '...KWWWGGGK..', '...KWWGGGGDK.', '...KWWWGGDKK.', '....KWWWKK...', '.....Y.Y.....', '....YYYY.....'],
}

/** The gull, 13 by 11. He looks one way, and then he looks the other way. */
export const paintGull = (look: keyof typeof GULL) => picture(13, 11, brush => stamp(brush, GULL[look], { K: PLUM, W: '#FFFFFF', G: '#A9B4C2', D: '#5B6478', Y: YELLOW }))

/** Three posts and a rope, 50 by 26. Broken: sharp on top. Mended: soft red tops, and one of them gives when it is leant on. */
export function paintQueuePosts(isMended: boolean, squashed = -1) {
  return picture(50, 28, (brush) => {
    shade(brush, 1, 25, 48, 3)
    rope(brush, 6, 13, 19, 5)
    rope(brush, 26, 13, 19, 5)
    for (const [index, x] of [3, 23, 43].entries()) {
      const lean = isMended ? 0 : index - 1
      outlined(brush, '#4A5A80', x - 3, 23, 10, 5)
      box(brush, PLUM, x, 8, 5, 17)
      box(brush, '#C9D3DF', x + 1, 9, 3, 15)
      box(brush, '#FFFFFF', x + 1, 9, 1, 15)
      if (isMended) {
        const isDown = index === squashed
        roundThing(brush, CORAL, x - 3 - (isDown ? 1 : 0), isDown ? 4 : 1, isDown ? 13 : 11, isDown ? 8 : 10)
        box(brush, '#FFB3A6', x - 1, isDown ? 5 : 3, 3, 2)
        continue
      }
      // Exactly as high as an elbow.
      for (let row = 0; row < 9; row++) {
        const wide = 1 + Math.floor(row / 2)
        box(brush, PLUM, x + 2 - Math.floor(wide / 2) - 1 + lean, row, wide + 2, 1)
        if (row > 1)
          box(brush, '#8FAEDC', x + 2 - Math.floor(wide / 2) + lean, row, wide, 1)
      }
    }
  })
}
