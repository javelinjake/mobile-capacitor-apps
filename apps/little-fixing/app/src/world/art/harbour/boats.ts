import type { Brush } from '../paint'
import { paintBoat } from '../kit/harbour-things'
import { write } from '../kit/letters'
import { hangs, line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, stamp, YELLOW } from '../paint'

/** Mags's corner: her boat and its hatch, her net and what lives in it, the fog bell. And the six fenders on the old quay's wall. */

/**
 * The red boat, 58 by 48, bow to the right. The hatch is on the front deck. Broken, its lid stands open with a bootlace on it;
 * mended, it is shut, with a bright catch.
 */
export function paintRedBoat(isMended: boolean) {
  return picture(58, 48, (brush) => {
    brush.drawImage(paintBoat({ hull: 'red' }), 0, 6)
    // Tyres, a rope over the side, and her name.
    write(brush, 'soup', 17, 38, '#FFF3DC')
    outlined(brush, '#8E8598', 33, 26, 15, 6)
    box(brush, '#C9D3DF', 34, 27, 13, 1)
    if (isMended) {
      outlined(brush, '#C99A5B', 32, 22, 17, 6)
      box(brush, '#E3B878', 33, 23, 15, 2)
      outlined(brush, YELLOW, 38, 24, 6, 6)
      box(brush, '#FFF3C4', 39, 25, 2, 1)
      return
    }
    box(brush, PLUM, 34, 27, 13, 4)
    box(brush, '#6FA9C9', 36, 29, 9, 1)
    // The lid, up on its edge and leaning, with the lace that is meant to hold it.
    for (let row = 0; row < 15; row++) {
      const lean = Math.floor(row / 4)
      box(brush, PLUM, 38 - lean, 27 - row, 17, 1)
      if (row > 0 && row < 14)
        box(brush, row % 5 === 0 ? '#A2784A' : row > 9 ? '#E3B878' : '#C99A5B', 39 - lean, 27 - row, 15, 1)
    }
    line(brush, CREAM, 44, 18, 50, 25)
    line(brush, CREAM, 46, 18, 43, 24)
    box(brush, CREAM, 43, 17, 4, 2)
    box(brush, CORAL, 50, 25, 2, 2)
  })
}

/** The green one by the jetty: 58 by 46, with washing on the stay and one patch of new paint. */
export function paintGreenBoat() {
  return picture(58, 46, (brush) => {
    brush.drawImage(paintBoat({ hull: 'green' }), 0, 4)
    write(brush, 'nearly', 16, 36, '#FFF3DC')
    box(brush, '#48BDAA', 8, 34, 5, 6)
    for (const [x, y, colour] of [[33, 10, CREAM], [38, 15, YELLOW], [43, 20, CORAL]] as const) {
      outlined(brush, colour, x, y, 5, 6)
      box(brush, 'rgba(32, 18, 58, 0.18)', x + 1, y + 4, 3, 1)
    }
  })
}

const FLOATS = 10
/** Where each float is, round the net: a ring 58 across and 26 deep. */
function floatAt(index: number) {
  return {
    x: Math.round(29 + 25 * Math.cos(index / FLOATS * Math.PI * 2 + 0.3)),
    y: Math.round(18 + 11 * Math.sin(index / FLOATS * Math.PI * 2 + 0.3)),
  }
}

/** What is left of the net in the water, 62 by 36, two frames. Broken: three floats, and a rope going straight down. Mended: ten, bobbing. */
export function paintNetInWater(isMended: boolean, frame = 0) {
  return picture(62, 36, (brush) => {
    const isOut = (index: number) => isMended || index === 3 || index === 4 || index === 5
    // The net itself, under the water and a bit see-through.
    brush.globalAlpha = isMended ? 0.75 : 0.45
    for (let y = 7; y < 30; y++) {
      const half = Math.round(24 * Math.sqrt(Math.max(0, 1 - ((y - 18) / 12) ** 2)))
      const from = isMended ? 29 - half : 29 - half
      const to = isMended ? 29 + half : 29 - Math.floor(half * 0.2)
      for (let x = from; x < to; x++) {
        if ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0)
          box(brush, '#A8D3C8', x, y, 1, 1)
      }
    }
    brush.globalAlpha = 1
    for (let index = 0; index < FLOATS; index++) {
      if (!isOut(index))
        continue
      const { x, y } = floatAt(index)
      const bob = (index + frame) % 2
      box(brush, '#9CCBE2', x - 4, y + 4, 9, 1)
      roundThing(brush, index % 2 === 0 ? CORAL : YELLOW, x - 3, y - 3 - bob, 7, 7)
      box(brush, '#FFFFFF', x - 1, y - 2 - bob, 2, 2)
    }
    if (isMended)
      return
    // The other half goes down here. Something has hold of it.
    line(brush, '#D9B47C', 24, 9, 45, 17)
    line(brush, '#D9B47C', 24, 28, 45, 19)
    oval(brush, '#1F557A', 36, 14, 20, 9)
    oval(brush, '#28658B', 38, 15, 16, 6)
    for (const [x, y, size] of [[42, 11, 3], [49, 9 - frame, 2], [46, 6 - frame, 2]] as const)
      oval(brush, '#D3EEF6', x, y, size, size)
  })
}

/** The rack on the quay the net is mended on, 34 by 28: a heap of wet net, or hung up tidily with the spare floats. */
export function paintNetRack(isMended: boolean) {
  return picture(34, 28, (brush) => {
    shade(brush, 0, 25, 34, 3)
    for (const pole of [0, 30])
      outlined(brush, '#8A6B4A', pole, 0, 4, 28)
    outlined(brush, '#A98A66', 0, 3, 34, 4)
    const mesh = (x: number, y: number, dark: boolean) => (x + y) % 4 === 0 || (x - y + 40) % 4 === 0 ? box(brush, dark ? '#1E6B62' : '#2B8C7E', x, y, 1, 1) : undefined
    for (let x = 4; x < 30; x++) {
      const long = isMended ? 15 : Math.max(0, 15 - Math.abs(x - 6))
      for (let y = 7; y < 7 + long; y++)
        mesh(x, y, y > 18)
    }
    if (isMended) {
      for (const [index, x] of [4, 10, 16, 22].entries())
        roundThing(brush, index % 2 === 0 ? CORAL : YELLOW, x, 5, 7, 7)
      return
    }
    // The rest of it, on the floor, in a puddle.
    oval(brush, '#6E86A8', 6, 23, 27, 5)
    for (let x = 9; x < 30; x++) {
      const tall = Math.round(8 * Math.sin((x - 9) / 21 * Math.PI) + 2)
      box(brush, '#1B4F4A', x, 26 - tall, 1, tall)
      for (let y = 26 - tall; y < 26; y++)
        mesh(x, y, false)
      box(brush, '#5BB5A2', x, 26 - tall, 1, 1)
    }
  })
}

const CRAB = [
  ['OO......OO', 'O..K..K..O', 'OO.O..O.OO', '.OOOOOOOO.', '..OoooooO.', '.O.OOOO.O.', 'O........O'],
  ['OO......OO', '.O.K..K.O.', 'OO.O..O.OO', '.OOOOOOOO.', '..OoooooO.', '..OOOOOO..', '.O......O.'],
]
/** Nobody has named him. 10 by 7, two frames. */
export const paintCrab = (frame: number) => picture(10, 7, brush => stamp(brush, CRAB[frame]!, { O: CORAL, o: '#B23F3A', K: PLUM }))

/** The fog bell in its frame, 26 by 40. `swing` is -1, 0 or 1. Broken: the bare clapper, a dull bell, and it hangs still. */
export function paintFogBell(isMended: boolean, swing: -1 | 0 | 1 = 0) {
  return picture(30, 40, (brush) => {
    shade(brush, 2, 36, 26, 4)
    for (const post of [4, 21]) {
      outlined(brush, '#33456E', post, 6, 5, 33)
      box(brush, '#4F6FA8', post + 1, 7, 1, 31)
    }
    outlined(brush, '#33456E', 2, 2, 26, 6)
    box(brush, '#6F8FCB', 3, 3, 24, 1)
    // A small roof, for the bell's sake.
    for (let row = 0; row < 4; row++)
      box(brush, row === 0 ? PLUM : CORAL, 13 - row * 4, row, 4 + row * 8, 1)
    box(brush, PLUM, 1, 4, 28, 1)
    const [face, light, dark] = isMended ? [YELLOW, '#FFE08A', '#C98622'] : ['#A89A6A', '#C4B98C', '#7F7350']
    const x = 15 + swing
    // The tongue first, so the bell is in front of it.
    box(brush, PLUM, x - 1 - swing * 2, 22, 3, 8)
    if (isMended)
      outlined(brush, CORAL, x - 3 - swing * 3, 26, 6, 6)
    else
      outlined(brush, '#8E8598', x - 2, 27, 5, 5)
    for (let row = 0; row < 16; row++) {
      const half = row < 3 ? 2 + row : row < 11 ? 5 + Math.floor((row - 3) / 4) : 7 + Math.floor((row - 11) / 2)
      const left = x - half + Math.round(-swing * row / 7)
      box(brush, PLUM, left - 1, 8 + row, half * 2 + 2, 1)
      box(brush, face, left, 8 + row, half * 2, 1)
      box(brush, light, left + 1, 8 + row, 2, 1)
      box(brush, dark, left + half * 2 - 3, 8 + row, 3, 1)
    }
    box(brush, PLUM, x - 9 - swing * 2, 24, 18, 1)
    if (!isMended) {
      // It has been hit on the same place for twenty years.
      line(brush, PLUM, 17, 14, 19, 18)
      line(brush, PLUM, 19, 18, 17, 21)
    }
  })
}

/** What a bong looks like: two arcs at each side, 44 by 22. */
export function paintBong(far: number) {
  return picture(44, 22, (brush) => {
    for (const [reach, tall] of [[13 + far * 3, 6], [17 + far * 3, 10]] as const) {
      for (let y = -tall; y <= tall; y++) {
        const bend = Math.round(3 * (y / tall) ** 2)
        box(brush, '#FFE08A', 22 - reach + bend, 11 + y, 1, 1)
        box(brush, '#FFE08A', 22 + reach - bend, 11 + y, 1, 1)
      }
    }
  })
}

/** Six of them along the wall, 16 apart, 96 by 24. Broken: three are flat and one is hissing. Mended: fat, and `squashed` is the one being leant on. */
export function paintFenders(isMended: boolean, squashed = -1) {
  return picture(96, 24, (brush) => {
    for (let index = 0; index < 6; index++) {
      const middle = 8 + index * 16
      box(brush, PLUM, middle - 1, 0, 2, 9)
      box(brush, '#D9B47C', middle - 1, 0, 1, 8)
      if (isMended)
        fender(brush, middle, 7, index === squashed)
      else
        flat(brush, middle, 8, index)
    }
  })
}

function fender(brush: Brush, middle: number, y: number, isSquashed: boolean) {
  const [wide, tall] = isSquashed ? [14, 13] : [12, 16]
  roundThing(brush, '#EE7F3B', middle - wide / 2, y, wide, tall)
  box(brush, CREAM, middle - wide / 2 + 1, y + 6, wide - 2, 3)
  box(brush, '#FFC09A', middle - 3, y + 2, 2, 3)
  box(brush, '#B95A24', middle + 2, y + 10, 2, 3)
  outlined(brush, '#33456E', middle - 2, y - 2, 4, 4)
}

function flat(brush: Brush, middle: number, y: number, index: number) {
  const lean = Math.round(scatter(index, 3, 311) * 2) - 1
  box(brush, PLUM, middle - 3, y, 6, 14)
  box(brush, PLUM, middle - 4 + lean, y + 9, 8, 6)
  box(brush, '#B97A55', middle - 2, y + 1, 4, 12)
  box(brush, '#B97A55', middle - 3 + lean, y + 10, 6, 4)
  box(brush, '#D8C9AC', middle - 2, y + 5, 4, 2)
  box(brush, '#8A5A3C', middle, y + 2, 1, 9)
  if (index === 3) {
    // The one that is making a noise about it.
    for (const [x, up] of [[5, 2], [7, 0], [7, 4]] as const)
      box(brush, '#D3EEF6', middle + x, y + up, 2, 1)
  }
}

/** The rope the net hangs from, or anything else tied between two posts. */
export function rope(brush: Brush, x: number, y: number, width: number, sag: number) {
  for (let across = 0; across < width; across++) {
    const down = y + hangs(across / width, sag)
    box(brush, PLUM, x + across, down - 1, 1, 4)
    box(brush, across % 4 < 2 ? '#EBCF9E' : '#D9B47C', x + across, down, 1, 2)
  }
}
