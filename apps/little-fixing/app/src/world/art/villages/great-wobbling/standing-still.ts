import type { Brush } from '../../paint'
import { hillTurf } from '../../kit/ground'
import { writeMiddle } from '../../kit/letters'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../../paint'
import { basket } from './machinery'

/** Great Wobbling’s last scene, from close to: a marble on a deck, a drawing of a boat, and a cable going down the other side. */

/** How far across the marble is, and how far up the boards the boots are standing. */
export const BIG_MARBLE = 30

/** The deck, from about as far off as a marble is. `boots` is where everybody’s feet are. */
export function paintBoards(width: number, height: number, boots: number) {
  return picture(width, height, (brush) => {
    // The boards get deeper as they get nearer.
    let y = 0
    for (let board = 0; y < height; board++) {
      const deep = 16 + board * 5
      const face = ['#D39A5F', '#CB9056', '#D8A268'][board % 3]!
      box(brush, face, 0, y, width, deep)
      box(brush, '#E9B981', 0, y, width, 2)
      box(brush, '#8A5A3C', 0, y + deep - 2, width, 2)
      for (let mark = 0; mark < width / 26; mark++) {
        const x = Math.floor(scatter(mark, board, 911) * width)
        const wide = 14 + Math.floor(scatter(mark, board, 913) * 40)
        box(brush, '#B87A4A', x, y + 5 + Math.floor(scatter(mark, board, 915) * (deep - 10)), wide, 1)
      }
      const end = Math.floor(scatter(board, 3, 917) * width)
      box(brush, '#8A5A3C', end, y, 2, deep)
      for (const nail of [end - 7, end + 6]) {
        roundThing(brush, '#98A1B3', nail, y + 5, 4, 4)
        roundThing(brush, '#98A1B3', nail, y + deep - 10, 4, 4)
      }
      y += deep
    }
    bootsOf(brush, width, boots)
  })
}

/** Yours, Stan’s, Dot’s and Morwenna’s, all pointing at it. And four that are not boots. */
function bootsOf(brush: Brush, width: number, ground: number) {
  const pairs = [['#4A3428', '#5A5280'], ['#5B3426', '#8E5BB0'], ['#1A2338', '#33456E'], ['#E8604E', '#4B6BE0']] as const
  const gap = Math.min(64, width / 4.4)
  pairs.forEach(([boot, leg], index) => {
    const x = Math.round(width / 2 + (index - 1.5) * gap - 17)
    shade(brush, x - 2, ground - 4, 38, 8, 0.28)
    for (const foot of [0, 18]) {
      outlined(brush, leg, x + foot + 2, -2, 12, ground - 18)
      box(brush, 'rgba(255, 255, 255, 0.2)', x + foot + 3, 0, 2, ground - 22)
      roundThing(brush, boot, x + foot, ground - 24, 16, 25)
      outlined(brush, boot, x + foot + 1, ground - 26, 14, 10)
      box(brush, 'rgba(255, 255, 255, 0.28)', x + foot + 3, ground - 12, 5, 3)
      for (const lace of [20, 16])
        box(brush, CREAM, x + foot + 5, ground - lace, 6, 1)
    }
  })
}

/** Blue, with a twist in it. It is as still as a marble. 30 by 34. */
export function paintBigMarble() {
  return picture(BIG_MARBLE + 8, BIG_MARBLE + 5, (brush) => {
    oval(brush, 'rgba(58, 32, 72, 0.32)', 5, BIG_MARBLE - 7, BIG_MARBLE + 2, 11)
    roundThing(brush, '#4B6BE0', 0, 0, BIG_MARBLE, BIG_MARBLE)
    oval(brush, '#7F97F2', 3, 2, 21, 20)
    oval(brush, '#4B6BE0', 6, 6, 20, 20)
    for (const [colour, lift] of [[YELLOW, 0], [CREAM, 3], [CORAL, 6]] as const) {
      for (let across = 0; across < 18; across++)
        box(brush, colour, 6 + across, Math.round(12 + lift + Math.sin(across / 3.2) * 4), 1, 2)
    }
    oval(brush, '#FFFFFF', 7, 5, 6, 5)
    box(brush, '#C7D2FA', 21, 22, 3, 2)
  })
}

/** Dot’s hand, and a yellow sleeve, from above: 44 by 90, with the ends of the fingers at the bottom. */
export function paintDotsHand() {
  return picture(48, 150, (brush) => {
    line(brush, PLUM, 34, -6, 26, 96, 28)
    line(brush, YELLOW, 35, -6, 27, 96, 25)
    line(brush, '#C98622', 52, -6, 44, 96, 6)
    outlined(brush, '#FFE09A', 12, 94, 30, 9)
    roundThing(brush, '#C98A66', 12, 102, 28, 26)
    for (const finger of [0, 1, 2])
      roundThing(brush, '#C98A66', 10 + finger * 9, 116, 10, 24 - finger * 2)
    box(brush, '#E3B08C', 15, 106, 12, 2)
  })
}

/** The goat has come to see. 74 by 56, from the left. */
export function paintGoatsHead(isChewing: boolean) {
  return picture(84, 70, (brush) => {
    outlined(brush, '#FFFDF4', -4, 26, 34, 44)
    line(brush, PLUM, 34, 18, 16, 1, 7)
    line(brush, '#8A7A6A', 34, 18, 17, 2, 5)
    line(brush, PLUM, 44, 16, 36, 0, 7)
    line(brush, '#8A7A6A', 44, 16, 37, 1, 5)
    roundThing(brush, '#FFFDF4', 20, 14, 38, 34)
    outlined(brush, '#FFFDF4', 40, 26, 33, 20)
    outlined(brush, '#E8DDC8', 44, 44 + (isChewing ? 3 : 0), 24, 7)
    outlined(brush, '#F093B4', 66, 28, 8, 9)
    box(brush, PLUM, 69, 32, 3, 2)
    outlined(brush, '#B87A52', 10, 24, 17, 10)
    // It has seen marbles before.
    outlined(brush, YELLOW, 44, 22, 10, 7)
    box(brush, PLUM, 46, 25, 6, 2)
    outlined(brush, '#E8DDC8', 46, 50 + (isChewing ? 3 : 0), 8, 14)
    outlined(brush, YELLOW, 14, 52, 14, 14)
    box(brush, PLUM, 19, 61, 4, 4)
  })
}

export const BOAT_DRAWING = { wide: 154, tall: 170 }
/** A boat that folds, on a paper bag from the café, with a mug ring on it for a sun. 154 by 170. */
export function paintBoatDrawing() {
  const { wide, tall } = BOAT_DRAWING
  return picture(wide + 4, tall + 6, (brush) => {
    shade(brush, 4, 5, wide, tall, 0.24)
    outlined(brush, '#F3E3C2', 0, 0, wide, tall)
    for (let fold = 26; fold < wide; fold += 34)
      box(brush, '#E2CDA4', fold, 1, 1, tall - 2)
    ring(brush, '#C99A5B', 118, 32, 17)
    ring(brush, '#D9B27A', 118, 32, 15)
    boat(brush, 77, 88)
    // And how it goes in a pocket: once, and once again.
    const ink = '#33456E'
    for (const [index, half] of [18, 11, 7].entries()) {
      const x = [30, 82, 124][index]!
      if (index < 1) {
        line(brush, ink, x - half, 134, x + half, 134, 2)
        line(brush, ink, x - half, 134, x - half + 6, 144, 2)
        line(brush, ink, x + half, 134, x + half - 6, 144, 2)
        line(brush, ink, x - half + 6, 144, x + half - 6, 144, 2)
      }
      else {
        outlined(brush, '#FFA765', x - half, 131, half * 2, index === 1 ? 13 : 9)
        line(brush, ink, x - half, 131, x + half, 131)
      }
      if (index < 2) {
        line(brush, CORAL, x + 21, 138, x + 31, 138, 2)
        line(brush, CORAL, x + 27, 134, x + 31, 138, 2)
        line(brush, CORAL, x + 27, 142, x + 31, 138, 2)
      }
    }
    writeMiddle(brush, 'Fits a pocket', 0, 154, wide, '#2F8A57')
  })
}

function ring(brush: Brush, colour: string, x: number, y: number, out: number) {
  for (let step = 0; step < 120; step++) {
    const angle = step / 120 * Math.PI * 2
    if (step % 40 > 3)
      box(brush, colour, Math.round(x + Math.cos(angle) * out), Math.round(y + Math.sin(angle) * out), 2, 2)
  }
}

function boat(brush: Brush, x: number, y: number) {
  const ink = '#33456E'
  // A paper sail, and a hull in four flat pieces with a line wherever it bends.
  for (let row = 0; row < 48; row++) {
    box(brush, '#FFFDF4', x - 2 - Math.round(row * 0.62), y - 58 + row, Math.round(row * 0.62), 1)
    box(brush, '#F78E7C', x + 3, y - 54 + row, Math.round(row * 0.5), 1)
  }
  line(brush, ink, x - 2, y - 60, x - 33, y - 10, 2)
  line(brush, ink, x - 33, y - 10, x - 2, y - 10, 2)
  line(brush, ink, x + 3, y - 56, x + 27, y - 6, 2)
  line(brush, ink, x, y - 62, x, y, 3)
  for (let row = 0; row < 24; row++) {
    const half = 52 - Math.round(row * 0.9)
    box(brush, row < 11 ? '#FFA765' : '#E8641C', x - half, y + row, half * 2, 1)
  }
  line(brush, ink, x - 52, y, x + 52, y, 2)
  line(brush, ink, x - 52, y, x - 30, y + 24, 2)
  line(brush, ink, x + 52, y, x + 30, y + 24, 2)
  line(brush, ink, x - 30, y + 24, x + 30, y + 24, 2)
  for (const bend of [-26, 0, 26]) {
    for (let dash = 0; dash < 24; dash += 5)
      box(brush, ink, x + bend, y + dash, 2, 3)
  }
  for (let wave = 0; wave < 11; wave++)
    line(brush, '#4FA3C6', x - 60 + wave * 11, y + 29 + wave % 2 * 3, x - 50 + wave * 11, y + 29 + (wave + 1) % 2 * 3, 2)
  // The sizes, by somebody who has only ever measured soup.
  const blue = '#4B6BE0'
  line(brush, blue, 12, y - 60, 12, y + 24)
  for (const end of [y - 60, y + 24])
    box(brush, blue, 9, end, 7, 1)
  box(brush, '#F3E3C2', 6, y - 23, 15, 9)
  writeMiddle(brush, '80', 6, y - 21, 15, blue)
}

/** Holding the bottom corner of it: one is Stan’s, and one is Dot’s. 52 wide. */
export function paintTwinsHand(side: -1 | 1) {
  const [sleeve, cuff, skin, dark] = side < 0 ? ['#F3E3C2', '#D8C39A', '#F0B898', '#CF8A70'] as const : [YELLOW, '#FFE09A', '#DDA584', '#B2775C'] as const
  return picture(52, 160, (brush) => {
    const inner = side < 0 ? 25 : 27
    line(brush, PLUM, inner + side * 6, 170, inner, 36, 27)
    line(brush, sleeve, inner + side * 6, 170, inner, 36, 24)
    outlined(brush, cuff, inner - 13, 30, 28, 9)
    for (const finger of [0, 1, 2, 3])
      roundThing(brush, finger === 3 ? dark : skin, side < 0 ? 22 : 7, 3 + finger * 8, 24, 11)
  })
}

// ---- The other side ----

/** Down from the top on the right, to a garden by the sea on the left. */
const slopeAt = (x: number, width: number, ground: number) => Math.round(ground - (x / width) ** 1.7 * ground * 0.62 + Math.sin(x / 17) * 3)
const GARDEN_X = 0.24

/** The far side of the mountain in the evening, with your own house at the bottom. */
export function paintOtherSide(width: number, height: number, ground: number) {
  return picture(width, height, (brush) => {
    const bands = ['#5F6FA8', '#8E86BC', '#C79AB6', '#F0B49C', '#F9D3A0', '#FCE6BE']
    bands.forEach((colour, band) => box(brush, colour, 0, Math.round(ground * 0.78 * band / bands.length), width, height))
    const sea = Math.round(ground * 0.8)
    box(brush, '#4F7FB0', 0, sea, width, height - sea)
    box(brush, '#FCE6BE', 0, sea, width, 1)
    for (let glint = 0; glint < 16; glint++)
      box(brush, '#F9D3A0', Math.floor(scatter(glint, 1, 921) * width), sea + 3 + Math.floor(scatter(glint, 2, 921) * 22), 5, 1)
    // The light is on.
    const light = Math.round(width * 0.08)
    shade(brush, light - 4, sea + 1, 14, 3, 0.3)
    outlined(brush, CREAM, light, sea - 24, 6, 26)
    box(brush, CORAL, light + 1, sea - 16, 4, 5)
    box(brush, CORAL, light + 1, sea - 5, 4, 4)
    outlined(brush, '#33456E', light - 1, sea - 30, 8, 6)
    box(brush, '#FFF3C4', light + 1, sea - 29, 4, 4)
    for (let x = 0; x < width; x++) {
      const y = slopeAt(x, width, ground)
      hillTurf(brush, x, y, 1, height - y)
      box(brush, '#93D67D', x, y, 1, 2)
    }
    for (let tree = 0; tree < 12; tree++) {
      const x = Math.floor(width * (0.45 + scatter(tree, 1, 923) * 0.55))
      fir(brush, x, slopeAt(x, width, ground) + 10 + Math.floor(scatter(tree, 2, 923) * 70))
    }
    house(brush, Math.round(width * GARDEN_X), slopeAt(Math.round(width * GARDEN_X), width, ground) + 14)
    // The top, where it has come from.
    const top = slopeAt(width - 1, width, ground)
    outlined(brush, '#A2683A', width - 22, top - 24, 30, 28)
    outlined(brush, '#C4603C', width - 28, top - 32, 40, 9)
    box(brush, '#3E2A3A', width - 17, top - 18, 20, 18)
  })
}

function fir(brush: Brush, x: number, y: number) {
  box(brush, '#7A4A33', x - 1, y - 3, 3, 5)
  for (let row = 0; row < 18; row++) {
    const half = Math.floor(row % 6 / 1.6) + Math.floor(row / 5)
    box(brush, PLUM, x - half - 1, y - 21 + row, half * 2 + 3, 1)
    box(brush, '#2F6F5B', x - half, y - 21 + row, half * 2 + 1, 1)
  }
}

/** Yours: the garden, the step, and a lamp on in the window. */
function house(brush: Brush, x: number, y: number) {
  outlined(brush, CREAM, x - 17, y - 24, 32, 24)
  for (let row = 0; row < 12; row++) {
    box(brush, PLUM, x - 20 + Math.max(0, 8 - row), y - 35 + row, 38 - Math.max(0, 8 - row) * 2, 1)
    if (row > 0 && row < 11)
      box(brush, row % 4 === 0 ? '#B23F3A' : CORAL, x - 19 + Math.max(0, 8 - row), y - 35 + row, 36 - Math.max(0, 8 - row) * 2, 1)
  }
  outlined(brush, '#FFE08A', x - 12, y - 18, 8, 8)
  box(brush, PLUM, x - 9, y - 17, 1, 6)
  outlined(brush, '#4F6FD0', x + 2, y - 15, 8, 15)
  outlined(brush, '#C9C2D2', x, y - 2, 13, 4)
  for (let post = 0; post < 6; post++)
    outlined(brush, CREAM, x + 18 + post * 6, y - 8, 4, 11)
}

/** The cable, and a basket on its way down it: `along` runs from 0, at the top, to 1, over your step. */
export function paintDownTheCable(brush: Brush, width: number, ground: number, along: number) {
  const from = { x: width - 8, y: slopeAt(width - 1, width, ground) - 14 }
  const garden = Math.round(width * GARDEN_X)
  const to = { x: garden + 34, y: slopeAt(garden, width, ground) - 34 }
  const at = (part: number) => ({ x: Math.round(from.x + (to.x - from.x) * part), y: Math.round(from.y + (to.y - from.y) * part + 40 * part * (1 - part)) })
  outlined(brush, '#7A4A33', to.x - 2, to.y - 1, 5, 47)
  for (let step = 0; step <= width; step++) {
    const { x, y } = at(step / width)
    box(brush, '#3A3458', x, y, 2, 1)
  }
  const { x, y } = at(along)
  brush.save()
  brush.translate(x - 9, y)
  basket(brush)
  // It has got a cloth on. Morwenna tucked it in.
  box(brush, CORAL, 2, 8, 15, 2)
  box(brush, CREAM, 5, 8, 2, 2)
  box(brush, CREAM, 11, 8, 2, 2)
  brush.restore()
}
