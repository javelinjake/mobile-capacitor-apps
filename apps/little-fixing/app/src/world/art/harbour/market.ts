import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { roof } from '../kit/roofs'
import { hangs, line, oval, roundThing } from '../kit/shapes'
import { awning } from '../kit/signs'
import { TIN, tinWall } from '../kit/walls'
import { reflection } from '../kit/water'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { paintVisitor } from '../people'

/** The long quay: the masts the lanterns go up on, the ladder, the anchor, the tin roof over the workbench, and Friday night. */

/** A mast for one end of a cable, 14 wide with the pole in the middle. The short ones stand on a roof. */
export function paintMast(tall = 68) {
  return picture(14, tall, (brush) => {
    shade(brush, 0, tall - 4, 14, 4)
    outlined(brush, CREAM, 4, 3, 6, tall - 6)
    box(brush, '#D8C9AC', 7, 4, 2, tall - 8)
    for (let band = 12; band < tall - 12; band += 20)
      box(brush, CORAL, 5, band, 4, 8)
    outlined(brush, '#33456E', 2, tall - 8, 10, 8)
    roundThing(brush, YELLOW, 3, 0, 8, 7)
  })
}

/** What Noor has put out: a ladder up the mast, a cone, and a second cone for the first cone, 34 by 62. And the lanterns, in a heap. */
export function paintLadder() {
  return picture(40, 62, (brush) => {
    shade(brush, 0, 58, 40, 4)
    for (let row = 0; row < 58; row++) {
      const x = 34 - Math.floor(row / 5)
      box(brush, PLUM, x - 1, row + 2, 4, 1)
      box(brush, '#D69A5E', x, row + 2, 2, 1)
      box(brush, PLUM, x - 11, row + 2, 4, 1)
      box(brush, '#E3B878', x - 10, row + 2, 2, 1)
      if (row % 8 === 5) {
        box(brush, PLUM, x - 8, row + 1, 8, 4)
        box(brush, '#D69A5E', x - 8, row + 2, 8, 2)
      }
    }
    cone(brush, 0, 46)
    cone(brush, 9, 48)
  })
}

/** 12 by 14. */
function cone(brush: Brush, x: number, y: number) {
  for (let row = 0; row < 11; row++) {
    const half = 1 + Math.floor(row / 3)
    box(brush, PLUM, x + 5 - half, y + row, half * 2 + 2, 1)
    box(brush, row > 3 && row < 7 ? '#FFFFFF' : '#EE7F3B', x + 6 - half, y + row, half * 2, 1)
  }
  outlined(brush, '#EE7F3B', x, y + 10, 12, 4)
}

/** Once they are up: the board that says when. 26 by 24, on the ground by the mast. */
export function paintMarketBoard(frame = 0) {
  return picture(30, 26, (brush) => {
    shade(brush, 1, 23, 28, 3)
    outlined(brush, '#7A4A33', 1, 0, 28, 24)
    box(brush, '#A2683A', 2, 1, 26, 1)
    box(brush, '#2F3A45', 4, 3, 22, 17)
    writeMiddle(brush, 'fri', 4, 5, 22, '#FFE08A')
    writeMiddle(brush, '4pm', 4, 12, 22, '#FFFFFF')
    // One of the clips, holding a small flag.
    box(brush, PLUM, 27, 0, 1, 8)
    outlined(brush, CORAL, 22 + frame, 0, 7, 5)
  })
}

/** Water off the bare cable: one drip, falling. 3 by 5. */
export function paintDrip() {
  return picture(3, 5, (brush) => {
    box(brush, '#9CCBE2', 1, 0, 1, 2)
    box(brush, '#D3EEF6', 0, 2, 3, 2)
    box(brush, '#9CCBE2', 1, 4, 1, 1)
  })
}

/** The lanterns again, lying on the water: a streak under each that has water under it. Two frames, `width` by 26. */
export function paintLanternsOnWater(width: number, sag: number, frame: number, hasWater: (x: number) => boolean = () => true) {
  return picture(width, 26, (brush) => {
    const count = Math.max(1, Math.floor((width - 12) / 22))
    const from = Math.round((width - (count - 1) * 22) / 2)
    for (let index = 0; index < count; index++) {
      const x = from + index * 22
      if (!hasWater(x))
        continue
      const colour = ['#FFD98A', '#FF9A7A', '#FFF3C4', '#9BE6D4'][index % 4]!
      const down = Math.max(0, 4 - hangs(x / width, sag) / 3)
      for (let row = 0; row < 11; row++) {
        const wide = Math.max(2, 9 - Math.floor(row * 0.7) - ((row + index + frame) % 2) * 3)
        const lean = ((row + frame) % 2 === 0 ? 1 : -1) * (row > 3 ? 1 : 0)
        box(brush, row < 2 ? '#FFFBE8' : colour, x - Math.floor(wide / 2) + lean, Math.round(down) + row * 2, wide, 1)
      }
    }
  })
}

/** The anchor off the old ferry, on its plinth: 34 by 50. */
export function paintAnchor() {
  return picture(36, 52, (brush) => {
    shade(brush, 0, 47, 36, 5, 0.26)
    outlined(brush, '#C6BCCB', 1, 34, 34, 17)
    box(brush, '#DDD5DD', 2, 35, 32, 2)
    box(brush, '#8F8799', 2, 45, 32, 5)
    outlined(brush, '#D6CFC9', 4, 29, 28, 7)
    box(brush, '#F1ECE8', 5, 30, 26, 1)
    outlined(brush, YELLOW, 11, 38, 14, 7)
    for (const row of [40, 42])
      box(brush, '#8A5A1C', 13, row, row === 40 ? 10 : 7, 1)
    // The ring, the stock, the shank and the arms.
    roundThing(brush, '#4A5A80', 13, 0, 10, 10)
    oval(brush, '#C6BCCB', 16, 3, 4, 4)
    brush.clearRect(16, 3, 4, 4)
    outlined(brush, '#4A5A80', 6, 9, 24, 5)
    box(brush, '#8FAEDC', 7, 10, 22, 1)
    outlined(brush, '#4A5A80', 15, 9, 6, 23)
    box(brush, '#8FAEDC', 16, 10, 1, 20)
    for (let step = 0; step < 13; step++) {
      const y = 28 - Math.floor(step * step / 15)
      for (const x of [17 - step, 18 + step]) {
        box(brush, PLUM, x - 1, y - 1, 3, 6)
        box(brush, '#4A5A80', x, y, 1, 4)
      }
    }
    for (const x of [1, 29]) {
      outlined(brush, '#4A5A80', x, 14, 6, 6)
      box(brush, '#8FAEDC', x + 1, 15, 3, 1)
    }
    // Somebody does the flowers.
    for (const [x, petal] of [[3, CORAL], [7, '#FFE08A'], [26, '#FFFFFF'], [30, CORAL]] as const) {
      box(brush, '#48B06E', x, 31, 4, 3)
      box(brush, petal, x + 1, 29, 2, 2)
    }
  })
}

/** What the workbench stands under: a tin back and a tin roof on two posts, 72 by 62. The bench goes in front of it. */
export function paintShelter() {
  return picture(72, 62, (brush) => {
    shade(brush, 2, 57, 68, 5, 0.3)
    outlined(brush, '#7A4A33', 5, 14, 62, 45)
    tinWall(brush, 7, 16, 58, 42, TIN.teal)
    box(brush, 'rgba(32, 18, 58, 0.34)', 7, 16, 58, 9)
    // Tools on nails, where the last person left them.
    for (const [x, colour] of [[13, CORAL], [20, YELLOW], [52, '#FFF3DC']] as const) {
      box(brush, PLUM, x, 27, 4, 4)
      box(brush, colour, x + 1, 28, 2, 2)
      box(brush, '#8A6B4A', x + 1, 31, 2, 7)
    }
    for (const post of [2, 65]) {
      outlined(brush, '#8A6B4A', post, 12, 5, 49)
      box(brush, '#A98A66', post + 1, 13, 1, 46)
    }
    roof(brush, 0, 0, 72, { kind: 'tin', deep: 18, lean: 5 })
  })
}

export type Stall = 'honey' | 'jumpers' | 'soup' | 'odds'
const CLOTHS: Record<Stall, string> = { honey: YELLOW, jumpers: TEAL, soup: CORAL, odds: '#4F6FD0' }

const GOODS: Record<Stall, (brush: Brush, x: number, base: number) => void> = {
  honey: (brush, x, base) => {
    for (let jar = 0; jar < 6; jar++) {
      if (jar === 2 || jar === 3)
        continue
      outlined(brush, '#F0A92E', x + jar * 8 - (jar > 3 ? 3 : 0), base - 7, 7, 9)
      box(brush, '#FFE08A', x + 1 + jar * 8 - (jar > 3 ? 3 : 0), base - 5, 2, 4)
      box(brush, CORAL, x + 1 + jar * 8 - (jar > 3 ? 3 : 0), base - 8, 5, 2)
    }
  },
  jumpers: (brush, x, base) => {
    for (const [index, wool] of [CORAL, '#8FA3E8', '#5FB36A', YELLOW].entries())
      outlined(brush, wool, x + (index % 2) * 1 + (index > 1 ? 30 : 0), base - 4 - (index % 2) * 4, 13, 6)
  },
  soup: (brush, x, base) => {
    outlined(brush, '#4A5A80', x, base - 9, 15, 11)
    box(brush, '#8FAEDC', x + 1, base - 8, 13, 1)
    box(brush, CORAL, x + 2, base - 10, 11, 2)
    for (const mug of [31, 38])
      outlined(brush, mug === 31 ? '#48BDAA' : CREAM, x + mug, base - 4, 6, 6)
  },
  odds: (brush, x, base) => {
    outlined(brush, '#8E8598', x, base - 6, 8, 8)
    line(brush, '#33456E', x + 11, base + 1, x + 14, base - 8, 2)
    outlined(brush, YELLOW, x + 30, base - 9, 7, 11)
    roundThing(brush, CORAL, x + 38, base - 5, 7, 7)
  },
}

/** A stall, 50 by 48, with somebody behind it. Three tiles across. */
export function paintStall(which: Stall, keeper: number) {
  return picture(52, 50, (brush) => {
    shade(brush, 0, 45, 52, 5, 0.3)
    for (const pole of [2, 47])
      outlined(brush, '#A98A66', pole, 6, 4, 42)
    brush.drawImage(paintVisitor(keeper).down.stand, 19, 12)
    // A table with a cloth to the ground.
    outlined(brush, CREAM, 1, 29, 50, 19)
    box(brush, '#FFFFFF', 2, 30, 48, 5)
    box(brush, '#D8C9AC', 2, 36, 48, 1)
    for (let fold = 7; fold < 48; fold += 8)
      box(brush, '#D8C9AC', fold, 37, 1, 10)
    GOODS[which](brush, 4, 33)
    awning(brush, 0, 0, 52, CLOTHS[which], 14)
  })
}

/** Little flags along a line, for over the market. Any width, 16 tall with the sag. */
export function paintBunting(width: number, sag = 6) {
  return picture(width, sag + 11, (brush) => {
    for (let x = 0; x < width; x++)
      box(brush, PLUM, x, hangs(x / width, sag), 1, 1)
    for (let flag = 0; flag * 9 + 10 < width; flag++) {
      const x = 4 + flag * 9
      const y = 1 + hangs((x + 3) / width, sag)
      const colour = [CORAL, CREAM, YELLOW, TEAL][flag % 4]!
      for (let row = 0; row < 7; row++) {
        const inset = Math.floor(row / 2)
        box(brush, PLUM, x + inset - 1, y + row, 9 - inset * 2, 1)
        if (row < 6)
          box(brush, colour, x + inset, y + row, 7 - inset * 2, 1)
      }
    }
  })
}

const STEPS = ['down', 'right', 'up', 'left'] as const
/** Two people going round each other, 34 by 32, four frames, and the bucket. */
export function paintDancers(turn: number) {
  return picture(40, 32, (brush) => {
    shade(brush, 1, 28, 30, 4)
    const [one, two] = [paintVisitor(4)[STEPS[turn % 4]!], paintVisitor(5)[STEPS[(turn + 2) % 4]!]]
    const across = [0, 3, 0, -3][turn % 4]!
    brush.drawImage(turn % 2 === 0 ? one.left : one.right, 3 + across, 4 - (turn % 2))
    brush.drawImage(turn % 2 === 0 ? two.right : two.left, 15 - across, 4 - (turn % 2))
    outlined(brush, '#8FAEDC', 31, 21, 9, 10)
    box(brush, '#C9D3DF', 32, 22, 2, 8)
    box(brush, PLUM, 33, 19, 5, 3)
    box(brush, '#5BE0A0', 34, 19, 3, 2)
  })
}

/** Two people and one mug, 32 by 28. */
export function paintSharers() {
  return picture(32, 30, (brush) => {
    shade(brush, 1, 26, 30, 4)
    brush.drawImage(paintVisitor(1).right.stand, 1, 2)
    brush.drawImage(paintVisitor(3).left.stand, 17, 2)
    outlined(brush, CORAL, 13, 15, 6, 6)
    for (const [x, y] of [[14, 11], [16, 8]] as const)
      box(brush, '#FFFFFF', x, y, 1, 3)
  })
}

/** The way out for trams and nobody else: a striped pole across the road, 56 tall. */
export function paintBarrier() {
  return picture(12, 66, (brush) => {
    shade(brush, 0, 62, 12, 4)
    for (let step = 0; step < 7; step++) {
      box(brush, PLUM, 3, 2 + step * 8, 6, 8)
      box(brush, step % 2 === 0 ? CORAL : '#FFFFFF', 4, 2 + step * 8, 4, 8)
    }
    outlined(brush, '#33456E', 1, 56, 10, 9)
  })
}

/** One lamp on the water. */
export const lampOnWater = (brush: Brush, x: number, y: number) => reflection(brush, x, y, 24)
