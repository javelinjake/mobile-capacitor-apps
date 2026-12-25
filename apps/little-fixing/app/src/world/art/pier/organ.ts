import type { Brush } from '../paint'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** The fair organ, 86 by 80: gold pipes, a drum at each side, a small bandmaster, and a face that smiles whatever happens. */

const WIDE = 86
const TALL = 80
/** How tall each pipe is, from one side to the other. */
const PIPES = [12, 16, 20, 24, 27, 24, 27, 24, 20, 16, 12]
/** Which of the twelve keys are out. */
const OUT = [1, 3, 4, 6, 9, 10]

/** `frame` is 0 to 3, once it can play. Broken, its lamps are out and it has gaps in its teeth. */
export function paintOrgan(isMended: boolean, frame = 0) {
  return picture(WIDE, TALL, (brush) => {
    shade(brush, 0, 75, WIDE, 5, 0.28)
    base(brush)
    pipes(brush, isMended)
    for (const x of [0, 68])
      tower(brush, x, isMended && (frame + (x > 0 ? 1 : 0)) % 2 === 0)
    crown(brush, isMended && frame === 3)
    bandmaster(brush, isMended ? frame : null)
    keys(brush, isMended ? frame : null)
    lamps(brush, isMended ? frame : null)
  })
}

function base(brush: Brush) {
  for (const x of [9, 63]) {
    roundThing(brush, '#7A4A33', x, 63, 14, 14)
    roundThing(brush, YELLOW, x + 4, 67, 6, 6)
  }
  outlined(brush, '#2B9C8F', 1, 52, 84, 18)
  box(brush, '#48BDAA', 2, 53, 82, 1)
  box(brush, '#1E7470', 2, 66, 82, 3)
  outlined(brush, '#FFF3DC', 24, 55, 38, 11)
  // Scrolls, gold on cream.
  for (const [x, way] of [[28, 1], [56, -1]] as const) {
    line(brush, '#E9B13F', x, 63, x + way * 9, 58)
    box(brush, '#C2406B', x + way * 11, 59, 3, 3)
    box(brush, '#E9B13F', x, 58, 3, 3)
  }
  box(brush, '#C2406B', 41, 58, 4, 5)
  box(brush, '#E16E9A', 42, 59, 2, 2)
}

function pipes(brush: Brush, isBright: boolean) {
  outlined(brush, '#33284A', 13, 12, 60, 32)
  PIPES.forEach((tall, index) => {
    const x = 16 + index * 5
    box(brush, PLUM, x - 1, 40 - tall, 6, tall)
    box(brush, isBright ? '#E9B13F' : '#C9A35A', x, 41 - tall, 4, tall)
    box(brush, isBright ? '#FFE08A' : '#DDBF80', x, 41 - tall, 1, tall)
    box(brush, PLUM, x + 1, 46 - tall, 2, 2)
  })
}

/** Each side has a drum in it. Struck, it jumps. */
function tower(brush: Brush, x: number, isStruck: boolean) {
  outlined(brush, CORAL, x + 1, 16, 16, 37)
  box(brush, '#F78E7C', x + 2, 17, 2, 35)
  box(brush, '#B23F3A', x + 14, 17, 2, 35)
  outlined(brush, YELLOW, x, 13, 18, 6)
  box(brush, '#FFE08A', x + 1, 14, 16, 1)
  roundThing(brush, YELLOW, x + 5, 5, 8, 9)
  box(brush, '#FFF3C4', x + 7, 7, 2, 2)
  roundThing(brush, '#FFF3DC', x + 3, 25 - (isStruck ? 1 : 0), 12, 12)
  roundThing(brush, '#4F6FD0', x + 5, 27 - (isStruck ? 1 : 0), 8, 8)
  box(brush, '#FFF3DC', x + 8, 30 - (isStruck ? 1 : 0), 2, 2)
  line(brush, '#7A4A33', x + (isStruck ? 8 : 4), isStruck ? 34 : 40, x + 12, 44, 2)
}

/** The sun on the top, looking pleased to see you. */
function crown(brush: Brush, isBlinking: boolean) {
  for (const [x, y, wide] of [[18, 8, 14], [54, 8, 14], [24, 4, 12], [50, 4, 12]] as const)
    roundThing(brush, '#2B9C8F', x, y, wide, 12)
  roundThing(brush, '#C98622', 30, 0, 26, 21)
  roundThing(brush, '#FFD98A', 32, 1, 22, 18)
  for (const x of [38, 46])
    box(brush, PLUM, x, isBlinking ? 9 : 7, 2, isBlinking ? 1 : 3)
  for (const x of [35, 49])
    box(brush, '#F09A78', x, 11, 3, 2)
  box(brush, PLUM, 39, 13, 8, 1)
  box(brush, PLUM, 38, 12, 1, 1)
  box(brush, PLUM, 47, 12, 1, 1)
}

/** He keeps time. With the keys out he has nothing to keep, and looks at his shoes. */
function bandmaster(brush: Brush, frame: number | null) {
  const nod = frame === null ? 1 : frame % 2
  outlined(brush, '#C2406B', 38, 32, 10, 9)
  box(brush, YELLOW, 42, 33, 2, 7)
  roundThing(brush, '#F4BC94', 39, 24 + nod, 8, 9)
  outlined(brush, '#33456E', 39, 21 + nod, 8, 5)
  box(brush, YELLOW, 40, 24 + nod, 6, 1)
  if (frame === null)
    return line(brush, CREAM, 48, 38, 51, 43)
  const [x, y] = [[52, 24], [55, 30], [52, 35], [55, 30]][frame % 4]!
  line(brush, PLUM, 46, 34, x! - 1, y!, 3)
  line(brush, CREAM, 47, 35, x!, y!)
}

function keys(brush: Brush, frame: number | null) {
  outlined(brush, '#7A4A33', 8, 41, 70, 14)
  box(brush, '#A2683A', 9, 42, 68, 1)
  box(brush, '#33203A', 11, 43, 64, 11)
  for (let key = 0; key < 12; key++) {
    const x = 12 + key * 5 + (key > 5 ? 2 : 0)
    if (frame === null && OUT.includes(key))
      continue
    // A run up and down it, over and over.
    const isDown = frame !== null && [key % 4, (key + 2) % 4].includes(frame)
    const y = isDown ? 46 : 44
    box(brush, '#FFFDF4', x, y, 4, 8)
    box(brush, '#D8C9AC', x, y + 7, 4, 1)
    box(brush, frame !== null && OUT.includes(key) ? '#F78E7C' : '#FFFFFF', x, y, 4, 2)
  }
}

const LIT = ['#FFF3C4', '#FF9A86', '#FFE08A', '#9BE6D4']

function lamps(brush: Brush, frame: number | null) {
  for (let lamp = 0; lamp < 14; lamp++) {
    const isOn = frame !== null && (lamp + frame) % 2 === 0
    box(brush, isOn ? LIT[lamp % 4]! : '#8A6B4A', 3 + lamp * 6, 51, 2, 2)
  }
}

/** Its lamps after dark, four frames, over the same place. */
export function paintOrganLit(frame: number) {
  return picture(WIDE, TALL, (brush) => {
    lamps(brush, frame)
    for (let lamp = 0; lamp < 10; lamp++) {
      const along = lamp / 9 * Math.PI
      if ((lamp + frame) % 2 === 0)
        box(brush, LIT[lamp % 4]!, Math.round(42 - Math.cos(along) * 12), Math.round(12 - Math.sin(along) * 11), 2, 2)
    }
    oval(brush, 'rgba(255, 243, 196, 0.5)', 34, 3, 18, 14)
    for (const x of [6, 74])
      box(brush, '#FFF3C4', x, 7, 3, 3)
  })
}

/** Two lines of music, going up from it. Three frames, 60 by 34. */
export function paintTune(frame: number) {
  return picture(62, 36, (brush) => {
    for (const [index, colour] of [TEAL, CORAL, '#C2406B', '#4F6FD0'].entries()) {
      const risen = (index * 9 + frame * 3) % 27
      const x = 4 + index * 15 + Math.round(Math.sin((risen + index * 5) / 4) * 3)
      const y = 28 - risen
      box(brush, '#FFFFFF', x - 1, y - 1, 9, 9)
      box(brush, colour, x, y + 4, 3, 3)
      box(brush, colour, x + 2, y, 1, 6)
      if (index % 2 === 0) {
        box(brush, colour, x + 2, y, 5, 2)
        box(brush, colour, x + 6, y, 1, 6)
        box(brush, colour, x + 4, y + 4, 3, 3)
      }
      else {
        box(brush, colour, x + 3, y + 1, 2, 1)
        box(brush, colour, x + 4, y + 2, 1, 1)
      }
    }
  })
}
