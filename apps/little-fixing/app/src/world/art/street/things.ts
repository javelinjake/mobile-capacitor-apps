import type { Brush } from '../paint'
import { isTooColdToSitOut } from '@ld/little-fixing-core'
import { paintCup, paintPlate } from '../kit/cookery'
import { paintChair, paintRoundTable } from '../kit/furniture'
import { wordsWide, write, writeMiddle } from '../kit/letters'
import { asEvergreen, bedNow, dressNow } from '../kit/months'
import { bareEarth } from '../kit/nature'
import { line, oval, roundThing } from '../kit/shapes'
import { paintBench, paintBicycle, paintStreetLamp } from '../kit/street-things'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** What people have put out along the high street. Every one is a sprite with its feet on the bottom row. */

const LEAVES = ['#C4603C', '#D99A1E', '#7A9A48']

/** The slot in the right half of the post office doors, 24 by 20: a hole with leaves in it, or a brass flap that snaps. */
export function paintLetterbox(look: 'broken' | 'mended' | 'snapping') {
  return picture(24, 20, (brush) => {
    if (look === 'broken') {
      outlined(brush, '#C98622', 4, 2, 16, 8)
      box(brush, '#1A1228', 5, 3, 14, 6)
      for (const [x, y, wide, colour] of [[6, 6, 4, 0], [9, 7, 3, 2], [14, 5, 4, 1], [13, 9, 3, 0], [7, 10, 2, 1]] as const)
        box(brush, LEAVES[colour]!, x, y, wide, 2)
      // The rest are on the step.
      for (const [x, y, colour] of [[1, 17, 0], [5, 18, 1], [10, 16, 2], [15, 18, 0], [20, 17, 1], [13, 14, 1]] as const) {
        box(brush, LEAVES[colour]!, x, y, 3, 1)
        box(brush, LEAVES[colour]!, x + 1, y - 1, 2, 1)
      }
      return
    }
    outlined(brush, '#D9A02E', 4, 2, 16, 8)
    if (look === 'snapping') {
      box(brush, '#1A1228', 6, 4, 12, 4)
      box(brush, CREAM, 8, 5, 8, 4)
      box(brush, '#4F6FD0', 13, 6, 2, 1)
      outlined(brush, '#F2C14E', 5, 0, 14, 4)
      return
    }
    box(brush, '#FFE08A', 5, 3, 14, 2)
    box(brush, '#FFFFFF', 7, 3, 4, 1)
    box(brush, '#8A5A1C', 6, 7, 12, 1)
  })
}

/** The gate to the allotments, 32 across: shut with a padlock on it, or swung back both sides. */
export function paintLaneGate(isOpen: boolean) {
  return picture(34, 24, (brush) => {
    if (isOpen) {
      for (const x of [0, 28]) {
        outlined(brush, '#2B8C7E', x, 2, 6, 22)
        box(brush, '#5FD0C2', x + 1, 3, 4, 1)
        box(brush, '#1E6B62', x + 3, 4, 2, 18)
      }
      return
    }
    shade(brush, 0, 21, 34, 3)
    for (const x of [0, 17]) {
      outlined(brush, '#2B8C7E', x, 2, 17, 20)
      box(brush, '#5FD0C2', x + 1, 3, 15, 2)
      for (const plank of [4, 8, 12])
        box(brush, '#1E6B62', x + plank, 5, 1, 15)
      box(brush, '#1E6B62', x + 1, 18, 15, 2)
    }
    box(brush, '#C9CED8', 13, 8, 8, 2)
    outlined(brush, YELLOW, 13, 10, 8, 8)
    box(brush, PLUM, 16, 13, 2, 3)
  })
}

/** Over the gate: where it goes. */
export function laneArch(brush: Brush, x: number, feet: number) {
  for (const post of [x, x + 40]) {
    outlined(brush, '#7A4A33', post, feet - 36, 6, 36)
    box(brush, '#9C6242', post + 1, feet - 35, 1, 33)
  }
  const long = wordsWide('Allotments') + 10
  outlined(brush, '#FFF3DC', x + 23 - Math.floor(long / 2), feet - 38, long, 11)
  box(brush, 'rgba(32, 18, 58, 0.16)', x + 24 - Math.floor(long / 2), feet - 29, long - 2, 1)
  writeMiddle(brush, 'Allotments', x + 23 - Math.floor(long / 2), feet - 35, long, '#5B3426')
}

/** A board on legs outside The Chipped Mug, 16 by 20. */
export function paintTeaBoard() {
  return picture(17, 20, (brush) => {
    shade(brush, 0, 17, 17, 3)
    outlined(brush, '#A2683A', 0, 0, 17, 18)
    box(brush, '#33284A', 2, 2, 13, 13)
    write(brush, 'Tea', 3, 4, '#FFF8EA')
    box(brush, 'rgba(255, 248, 234, 0.3)', 3, 11, 9, 1)
    box(brush, CORAL, 6, 12, 5, 1)
  })
}

/** A table for two outside, 50 across, with half a scone. From November to February it is shut up, with a chair stood on it out of the wet. */
export function paintCafeTable() {
  return picture(50, 32, (brush) => {
    const put = (canvas: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(canvas, x, feet - canvas.height)
    if (isTooColdToSitOut(dressNow().month)) {
      put(paintRoundTable({ tone: 'cream', leg: 'iron' }), 11, 32)
      // Upside down, with its legs in the air, the way everybody does it.
      for (const leg of [18, 23, 28])
        outlined(brush, leg === 23 ? '#A9763C' : '#D9A05E', leg, leg === 23 ? 2 : 0, 3, 11)
      outlined(brush, '#2E9E8E', 16, 10, 17, 5)
      box(brush, '#58C2B2', 17, 11, 15, 1)
      return
    }
    put(paintChair({ facing: 'right', tone: 'honey', seat: 'teal' }), 0, 28)
    put(paintChair({ facing: 'left', tone: 'honey', seat: 'teal' }), 37, 28)
    put(paintRoundTable({ tone: 'cream', leg: 'iron' }), 11, 32)
    put(paintCup({ tone: 'coral' }), 14, 15)
    put(paintPlate('bun'), 23, 16)
  })
}

/** Dev's, with a pillow for the ride home. 32 by 25. */
export function paintSleepyBicycle() {
  return picture(32, 25, (brush) => {
    brush.drawImage(paintBicycle('#5A6FA8'), 0, 2)
    outlined(brush, '#FFFFFF', 22, 1, 10, 6)
    box(brush, '#D3DCF2', 23, 4, 8, 2)
  })
}

/** Two a day. 16 by 38. */
export function paintBusStop() {
  return picture(16, 38, (brush) => {
    shade(brush, 2, 35, 12, 3)
    outlined(brush, '#D9CFC0', 6, 12, 4, 25)
    box(brush, '#FFFFFF', 7, 13, 1, 23)
    outlined(brush, CORAL, 0, 0, 16, 13)
    box(brush, '#F0826E', 1, 1, 14, 1)
    writeMiddle(brush, 'Bus', 0, 4, 16, '#FFFFFF')
    outlined(brush, CREAM, 3, 16, 10, 12)
    for (const row of [19, 21, 25])
      box(brush, '#8E8598', 5, row, row === 25 ? 4 : 6, 1)
  })
}

/** Len's, 34 by 26: the flask and the paper at one end, and the end he sits on. */
export function paintLensBench() {
  return picture(34, 26, (brush) => {
    brush.drawImage(paintBench(), 0, 7)
    // A plate on the back of it, too small to read.
    box(brush, '#F2C14E', 21, 9, 6, 2)
    outlined(brush, '#4F6FA8', 3, 5, 6, 12)
    box(brush, '#8FAEDC', 4, 6, 1, 9)
    outlined(brush, CORAL, 3, 3, 6, 5)
    outlined(brush, '#F4F0E4', 10, 12, 9, 5)
    box(brush, '#8E8598', 12, 14, 5, 1)
  })
}

/** A telescope for looking at the lighthouse, 18 by 30, with its cap on until there is something to see. */
export function paintSeaTelescope(isCapped: boolean) {
  return picture(20, 30, (brush) => {
    shade(brush, 3, 27, 14, 3)
    outlined(brush, '#33456E', 5, 25, 10, 4)
    outlined(brush, '#33456E', 8, 11, 5, 15)
    box(brush, '#6F8FCB', 9, 12, 1, 13)
    outlined(brush, '#A9B4C2', 3, 2, 12, 10)
    box(brush, '#E1E8EF', 4, 3, 10, 2)
    outlined(brush, '#33456E', 0, 4, 5, 6)
    outlined(brush, isCapped ? CORAL : '#FFE9A8', 13, 1, isCapped ? 6 : 4, 12)
    box(brush, YELLOW, 7, 8, 4, 1)
  })
}

/** A deckchair, 24 by 26, facing the sea. Something is always asleep in it. */
export function paintDeckchair() {
  return picture(24, 26, (brush) => {
    shade(brush, 1, 23, 22, 3)
    for (const x of [1, 20]) {
      line(brush, PLUM, x, 24, x, 2, 3)
      line(brush, '#D9A05E', x + 1, 23, x + 1, 3)
    }
    for (let stripe = 0; stripe < 4; stripe++)
      box(brush, stripe % 2 === 0 ? CORAL : CREAM, 4 + stripe * 4, 2, 4, 18)
    box(brush, PLUM, 3, 1, 18, 1)
    box(brush, 'rgba(32, 18, 58, 0.2)', 4, 13, 16, 7)
    outlined(brush, '#D9A05E', 1, 19, 22, 4)
  })
}

/** Wren's: four towers, a flag, and a door big enough for a lorry. 30 by 24. From November to February, what the sea has left of it. */
export function paintSandcastle() {
  return picture(32, 26, (brush) => {
    if (isTooColdToSitOut(dressNow().month))
      return whatIsLeftOfIt(brush)
    shade(brush, 0, 22, 32, 4)
    outlined(brush, '#D9B968', 3, 13, 26, 11)
    box(brush, '#F3DDA6', 4, 14, 24, 1)
    for (const [x, y] of [[0, 9], [10, 6], [23, 9]] as const) {
      outlined(brush, '#E6C97C', x, y, 9, 24 - y)
      box(brush, '#FFF0C8', x + 1, y + 1, 7, 1)
      box(brush, '#C9A65C', x + 6, y + 3, 2, 19 - y)
      for (const notch of [x + 3, x + 6])
        box(brush, PLUM, notch, y, 1, 2)
    }
    box(brush, PLUM, 14, 0, 1, 7)
    box(brush, CORAL, 15, 0, 6, 4)
    outlined(brush, YELLOW, 10, 16, 11, 8)
    for (const slat of [18, 20, 22])
      box(brush, '#C98622', 11, slat, 9, 1)
  })
}

/** Two lumps, and the flag lying down. */
function whatIsLeftOfIt(brush: Brush) {
  shade(brush, 1, 22, 28, 3)
  roundThing(brush, '#E6C97C', 2, 15, 16, 9)
  roundThing(brush, '#E6C97C', 14, 17, 14, 7)
  box(brush, '#FFF0C8', 6, 16, 6, 1)
  box(brush, '#FFF0C8', 18, 18, 5, 1)
  line(brush, PLUM, 8, 16, 16, 12)
  box(brush, CORAL, 16, 10, 5, 4)
}

/** A lamp with somebody's glove tied to it, waving. */
export function paintGloveLamp() {
  return picture(20, 46, (brush) => {
    brush.drawImage(paintStreetLamp(), 0, 0)
    box(brush, CREAM, 4, 24, 7, 1)
    outlined(brush, CORAL, 9, 18, 7, 8)
    outlined(brush, CORAL, 14, 20, 4, 4)
    box(brush, CORAL, 13, 21, 3, 2)
    outlined(brush, '#FFE08A', 8, 24, 8, 4)
  })
}

/** A trestle with stripes and a lamp on it, 34 by 24: nobody has mended the path. */
export function paintBarrier() {
  return picture(34, 26, (brush) => {
    shade(brush, 1, 23, 32, 3)
    for (const x of [4, 26])
      outlined(brush, '#8A6B4A', x, 8, 4, 17)
    outlined(brush, CREAM, 0, 10, 34, 8)
    for (let stripe = 0; stripe < 4; stripe++) {
      for (let row = 0; row < 6; row++)
        box(brush, CORAL, 2 + stripe * 8 + Math.floor(row / 2), 11 + row, 4, 1)
    }
    roundThing(brush, YELLOW, 13, 2, 8, 8)
    box(brush, '#FFF3C4', 15, 4, 2, 2)
  })
}

/** Where the path has gone, with a puddle in it, 44 by 28. It lies on the ground. */
export function paintBrokenPath() {
  return picture(44, 30, (brush) => {
    oval(brush, '#9B8E80', 0, 0, 44, 30)
    oval(brush, '#7A5A48', 2, 2, 40, 27)
    oval(brush, '#6E86A8', 10, 9, 24, 13)
    oval(brush, '#8FAAC8', 14, 10, 14, 7)
    for (const [x, y, wide] of [[3, 12, 7], [33, 5, 8], [6, 22, 9], [30, 22, 8], [20, 2, 6]] as const) {
      outlined(brush, '#CFC4B8', x, y, wide, 5)
      box(brush, '#E3DAD0', x + 1, y + 1, wide - 2, 1)
    }
  })
}

/** The last of the rain, coming off a gutter into a puddle: 12 by 6. */
export function paintRing(frame: number) {
  const wide = [2, 6, 10][frame]!
  return picture(12, 6, (brush) => {
    const x = 6 - wide / 2
    const deep = Math.max(1, Math.floor(wide / 3))
    box(brush, '#F4FAFD', x + 1, 3 - deep, wide - 2, 1)
    box(brush, '#F4FAFD', x + 1, 3 + deep - 1, wide - 2, 1)
    if (deep > 1) {
      box(brush, '#F4FAFD', x, 4 - deep, 1, deep * 2 - 3)
      box(brush, '#F4FAFD', x + wide - 1, 4 - deep, 1, deep * 2 - 3)
    }
  })
}

/** A tub of flowers, 18 by 20. */
export function paintFlowerTub() {
  return picture(18, 20, (brush) => {
    shade(brush, 1, 17, 17, 3)
    outlined(brush, '#C2B6A6', 2, 9, 14, 10)
    outlined(brush, '#D9CFC0', 1, 8, 16, 4)
    const petals = bedNow([CORAL, '#FFE08A', '#FFFFFF', CORAL, '#FFFFFF', '#FFC7D3', '#FFE08A'])
    if (!petals)
      return bareEarth(brush, 1, 5, 16)
    oval(brush, PLUM, 0, 0, 18, 10)
    asEvergreen(() => oval(brush, '#2F8A57', 1, 1, 16, 8))
    for (const [index, [x, y]] of ([[3, 3], [7, 1], [11, 3], [14, 4], [5, 6], [9, 5], [12, 7]] as const).entries())
      box(brush, petals[index % petals.length]!, x, y, 2, 2)
  })
}

/** What Pat puts out once they have stopped poaching: a crate of them and a tin for the money. 24 by 18. */
export function paintTomatoes() {
  return picture(24, 18, (brush) => {
    shade(brush, 0, 15, 24, 3)
    for (const [x, y] of [[2, 2], [7, 0], [12, 2], [4, 4], [10, 4]] as const) {
      roundThing(brush, CORAL, x, y, 7, 7)
      box(brush, '#48B06E', x + 2, y + 1, 3, 1)
      box(brush, '#F7A596', x + 2, y + 3, 1, 1)
    }
    outlined(brush, '#C99A5B', 0, 8, 19, 9)
    box(brush, '#E3B878', 1, 9, 17, 1)
    box(brush, '#8A6238', 1, 12, 17, 1)
    outlined(brush, CREAM, 5, 10, 9, 5)
    box(brush, CORAL, 7, 12, 5, 1)
    outlined(brush, '#6F8FCB', 17, 9, 7, 8)
    box(brush, '#B9CBEB', 18, 10, 5, 1)
    box(brush, PLUM, 19, 11, 3, 1)
  })
}

/** A plastic cone, 11 by 13, for where the road has stopped being one. */
export function paintCone() {
  return picture(12, 14, (brush) => {
    shade(brush, 0, 11, 12, 3)
    for (let row = 0; row < 10; row++) {
      const half = 1 + Math.floor(row / 3)
      box(brush, PLUM, 5 - half, row, half * 2 + 2, 1)
      if (row > 0)
        box(brush, row === 4 || row === 5 ? CREAM : CORAL, 6 - half, row, half * 2, 1)
    }
    outlined(brush, '#C94A3B', 0, 9, 12, 4)
  })
}

/** The tune, on its way out of an open window. 20 by 30. */
export function paintNotes(frame: number) {
  return picture(20, 30, (brush) => {
    for (const [index, [x, y]] of ([[2, 22], [10, 15], [4, 7]] as const).entries()) {
      const up = y - frame * 2 + (index % 2)
      const along = x + (frame + index) % 3
      const colour = ['#FFF8EA', '#FFE08A', '#FFF8EA'][index]!
      box(brush, PLUM, along - 1, up + 3, 5, 4)
      box(brush, PLUM, along + 2, up - 2, 5, 3)
      box(brush, PLUM, along + 1, up - 1, 3, 6)
      box(brush, colour, along, up + 4, 3, 2)
      box(brush, colour, along + 2, up - 1, 1, 5)
      box(brush, colour, along + 3, up - 1, 3, 1)
    }
  })
}
