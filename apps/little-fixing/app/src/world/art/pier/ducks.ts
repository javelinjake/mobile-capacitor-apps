import type { Brush } from '../paint'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, mirrored, outlined, picture, PLUM, shade, stamp, TEAL, YELLOW } from '../paint'
import { paintVisitor } from '../people'

/** Hook-a-duck, the prizes, and Gerald. */

const DUCK = [
  '..KKK....',
  '.KYYYK...',
  'OYEYYK.KK',
  'OOYYYKKYK',
  '.KYYYYYYK',
  '.KYYyyyK.',
  '..KKKKK..',
]
const INK = { K: PLUM, Y: '#FFD23F', y: '#E0A21E', E: PLUM, O: '#EE7F3B' }
const paintDuck = () => picture(9, 7, brush => stamp(brush, DUCK, INK))

const POND = { x: 43, y: 38, across: 32, down: 9 }
const DUCKS = 10
/** Steps from one duck to the next. */
export const PADDLES = 5

/** The pond, 86 by 66. The ducks go round, and are all the same, so it comes round again in five steps. With rings they are worth hooking. */
export function paintPond(hasRings: boolean, step: number) {
  return picture(86, 66, (brush) => {
    shade(brush, 0, 60, 86, 6, 0.26)
    tub(brush)
    const left = paintDuck()
    const right = mirrored(left)
    const ducks = Array.from({ length: DUCKS }, (_, duck) => (duck + step / PADDLES) / DUCKS * Math.PI * 2)
      .map(angle => ({ x: Math.round(POND.x + Math.cos(angle) * POND.across), y: Math.round(POND.y + Math.sin(angle) * POND.down), isGoingLeft: Math.sin(angle) > 0 }))
      .sort((one, other) => one.y - other.y)
    const float = ({ x, y, isGoingLeft }: typeof ducks[number], index: number) => {
      const top = y - 5 + (index + step) % 2
      box(brush, '#A9E0EC', x - 6, top + 6, 12, 1)
      brush.drawImage(isGoingLeft ? left : right, x - 4, top)
      if (hasRings)
        ring(brush, x + (isGoingLeft ? -3 : -1), top - 4, index)
    }
    ducks.filter(({ y }) => y < POND.y).forEach(float)
    pillar(brush)
    ducks.filter(({ y }) => y >= POND.y).forEach(float)
  })
}

/** Its bulbs after dark, round the edge of the tent. Two frames. */
export function paintPondLit(frame: number) {
  return picture(86, 66, (brush) => {
    for (let bulb = 0; bulb < 10; bulb++)
      box(brush, (bulb + frame) % 2 === 0 ? '#FFF3C4' : '#FF9A86', 24 + bulb * 4, 15, 3, 2)
  })
}

/** A hoop on the top of its head, 5 by 5. Hook that. */
function ring(brush: Brush, x: number, y: number, index: number) {
  const colour = index % 2 === 0 ? CORAL : '#FFFFFF'
  for (const [left, top, wide, tall] of [[1, 0, 3, 1], [0, 1, 1, 3], [4, 1, 1, 3], [1, 4, 3, 1]] as const)
    box(brush, colour, x + left, y + top, wide, tall)
}

/** A round tub with a striped skirt. */
function tub(brush: Brush) {
  for (let x = 0; x < 86; x++) {
    const lean = (x + 0.5 - 43) / 43
    const y = 38 + Math.round(Math.sqrt(1 - lean * lean) * 15)
    const isEdge = x === 0 || x === 85
    box(brush, PLUM, x, 36, 1, y - 36 + 10)
    if (!isEdge)
      box(brush, Math.floor(x / 8) % 2 === 0 ? CORAL : CREAM, x, 36, 1, y - 36 + 9)
    box(brush, 'rgba(32, 18, 58, 0.2)', x, y + 5, 1, 4)
  }
  roundThing(brush, '#FFFFFF', 0, 21, 86, 34)
  roundThing(brush, '#C9D3DF', 2, 23, 82, 30)
  oval(brush, '#3FA3C4', 4, 25, 78, 26)
  oval(brush, '#2F8FB2', 5, 25, 76, 7)
  for (const [x, y, wide] of [[14, 38, 7], [60, 44, 9], [30, 46, 6], [56, 33, 6]] as const)
    box(brush, '#7FD0E4', x, y, wide, 1)
}

function pillar(brush: Brush) {
  oval(brush, '#2F8FB2', 33, 36, 20, 6)
  outlined(brush, '#FFF3DC', 38, 12, 10, 27)
  for (let row = 14; row < 38; row += 8)
    box(brush, TEAL, 39, row, 8, 4)
  box(brush, 'rgba(32, 18, 58, 0.18)', 45, 13, 2, 25)
  // A striped top, like a very small tent.
  for (let row = 0; row < 14; row++) {
    const half = 2 + Math.round(row * 1.25)
    box(brush, PLUM, 43 - half - 1, row, half * 2 + 2, 1)
    for (let stripe = -half; stripe < half; stripe++)
      box(brush, Math.floor((stripe / half) * 3 + 6) % 2 === 0 ? CORAL : CREAM, 43 + stripe, row, 1, 1)
  }
  box(brush, PLUM, 23, 14, 40, 1)
  for (let scallop = 0; scallop < 10; scallop++)
    box(brush, scallop % 2 === 0 ? YELLOW : TEAL, 24 + scallop * 4, 15, 3, 2)
}

/** The table by it, 36 by 32: a striped cloth, and goldfish in bags. The near end is kept free for whoever has got on it. */
export function paintPrizes(frame: number) {
  return picture(36, 32, (brush) => {
    shade(brush, 0, 28, 36, 4)
    outlined(brush, CREAM, 0, 11, 36, 19)
    for (let stripe = 1; stripe < 35; stripe += 8)
      box(brush, '#4F8FCB', stripe, 17, 4, 12)
    box(brush, '#FFFFFF', 1, 12, 34, 4)
    box(brush, '#D8C9AC', 1, 16, 34, 1)
    for (const [index, x] of [17, 24, 30].entries()) {
      const y = [3, 1, 4][index]!
      roundThing(brush, '#BFE6F7', x, y + 2, index === 1 ? 8 : 6, 10)
      box(brush, PLUM, x + 2, y, 2, 3)
      box(brush, '#EE7F3B', x + 2 + (frame + index) % 2, y + 6, 3, 2)
    }
  })
}

const GERALD = [
  '....KKKKK.......',
  '...KYYYYYK......',
  '..KYYYYYYYK.....',
  '.OOYEYYYYYK...K.',
  'OOOYEYYYYYK..KYK',
  '.OOYYYYYYKKKKYYK',
  '...KYYYYYYYYYYYK',
  '..KYYYYYyyyyYYYK',
  '..KYYYYyYYYYyYYK',
  '..KYYYYYyyyyYYK.',
  '...KYYYYYYYYYK..',
  '....KKKKKKKKK...',
]

/** Gerald, 18 by 24, on his bucket. He is the only one with a bow tie. */
export function paintGerald(look: string) {
  const [dress, eyes] = look.split('/')
  return picture(18, 26, (brush) => {
    shade(brush, 1, 23, 16, 3)
    outlined(brush, '#8FAEDC', 2, 11, 14, 13)
    box(brush, '#C9D3DF', 4, 12, 2, 11)
    box(brush, '#5E7BA8', 12, 12, 3, 11)
    box(brush, PLUM, 1, 21, 16, 3)
    box(brush, '#8FAEDC', 2, 22, 14, 1)
    stamp(brush, eyes === 'shut' ? GERALD.map((row, index) => index === 3 ? row.replace('E', 'Y') : row) : GERALD, INK, 1, 0)
    if (dress === 'tie') {
      box(brush, PLUM, 3, 6, 9, 5)
      box(brush, '#C2406B', 4, 7, 3, 3)
      box(brush, '#C2406B', 8, 7, 3, 3)
      box(brush, '#FFFFFF', 7, 8, 1, 1)
    }
  })
}

/** The girl with the hook, 24 by 46, seen from behind. */
export function paintHookGirl(isDipping: boolean) {
  return picture(24, 48, (brush) => {
    shade(brush, 5, 44, 14, 4)
    brush.drawImage(paintVisitor(4).up.stand, 5, 21)
    line(brush, PLUM, 17, 33, 20, isDipping ? 9 : 5, 3)
    line(brush, '#E9B479', 18, 33, 21, isDipping ? 9 : 5)
    line(brush, '#FFFFFF', 21, isDipping ? 9 : 5, 21, isDipping ? 17 : 10)
    box(brush, PLUM, 20, isDipping ? 18 : 11, 3, 1)
  })
}
