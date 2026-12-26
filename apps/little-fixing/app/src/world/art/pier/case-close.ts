import type { Brush } from '../paint'
import { icon } from '../icons'
import { tones } from '../kit/colours'
import { writeMiddle } from '../kit/letters'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, stamp, YELLOW } from '../paint'

/** The claw machine from close enough to fog the glass: the case, the claw and its rails, the bear, and the drawer. */

/** Where the case is in the picture. */
export interface Case {
  width: number
  height: number
  /** Inside the glass: its sides, its top, and where the floor begins at the back and ends at the front. */
  left: number
  right: number
  top: number
  floorBack: number
  floorFront: number
  /** How much narrower the floor is on each side at the back. */
  lean: number
  /** The way out, in the front corner. */
  chute: { x: number, y: number, wide: number, deep: number }
}

const PINK = tones('pink')
const STEEL = tones('steel')
const PLUSH = ['#6E5AA8', '#64519C'] as const
const PLUSH_LINE = '#58468C'

export function paintCaseBehind(plan: Case, rows: readonly number[]) {
  const { width, height, left, right, top, floorBack, floorFront, lean } = plan
  return picture(width, height, (brush) => {
    box(brush, PINK.main, 0, 0, width, height)
    box(brush, PINK.light, 0, 0, width, 1)
    box(brush, PINK.light, 1, 0, 2, height)
    box(brush, PINK.shade, width - 3, 0, 2, height)
    sign(brush, width, top)
    box(brush, PLUM, left - 1, top - 1, right - left + 2, floorFront - top + 3)
    // The back wall, and a little of each side of it.
    box(brush, '#9FD3E6', left, top, right - left, floorFront - top + 1)
    box(brush, '#BFE6F7', left + lean, top, right - left - lean * 2, floorBack - top)
    box(brush, '#D3EEF6', left + lean, top, right - left - lean * 2, 5)
    for (let x = left + lean + 10; x < right - lean - 4; x += 18)
      box(brush, '#B0DDEF', x, top + 5, 1, floorBack - top - 5)
    for (let y = floorBack; y <= floorFront; y++) {
      const inset = Math.round(lean * (floorFront - y) / Math.max(1, floorFront - floorBack))
      box(brush, PLUSH[Math.floor((y - floorBack) / 3) % 2]!, left + inset, y, right - left - inset * 2, 1)
    }
    for (const y of rows)
      box(brush, PLUSH_LINE, left + lean + 2, y + 2, right - left - lean * 2 - 4, 1)
    box(brush, PLUM, left + lean, floorBack - 1, right - left - lean * 2, 1)
    chuteHole(brush, plan)
  })
}

function sign(brush: Brush, width: number, top: number) {
  if (top < 16)
    return
  outlined(brush, '#263557', 5, 3, width - 10, top - 7)
  const wide = 34
  const double = top >= 21
  const words = picture(wide, 5, small => writeMiddle(small, 'The claw', 0, 0, wide, '#FFE08A'))
  brush.drawImage(words, Math.round(width / 2 - (double ? wide : wide / 2)), 3 + Math.round((top - 7 - (double ? 10 : 5)) / 2), double ? wide * 2 : wide, double ? 10 : 5)
  for (const side of [12, width - 14]) {
    for (const bulb of [0, 6, 12])
      box(brush, YELLOW, side + (side < width / 2 ? bulb : -bulb), 3 + Math.round((top - 9) / 2), 2, 2)
  }
}

function chuteHole(brush: Brush, { chute: { x, y, wide, deep } }: Case) {
  outlined(brush, PLUM, x, y, wide, deep)
  box(brush, '#1D1530', x + 1, y + 1, wide - 2, deep - 2)
  box(brush, '#3A3458', x + 1, y + 1, wide - 2, 2)
}

/** What is in front of everything in the case: the near side of the chute, the shine on the glass, and the front of the machine. */
export function paintCaseFront(plan: Case, isWon: boolean) {
  const { width, height, left, right, top, floorFront, chute } = plan
  return picture(width, height, (brush) => {
    box(brush, 'rgba(211, 238, 246, 0.55)', chute.x, chute.y + chute.deep - 5, chute.wide, 5)
    box(brush, '#EAF6FB', chute.x, chute.y + chute.deep - 6, chute.wide, 1)
    for (let glint = 0; glint < Math.min(34, floorFront - top - 6); glint++) {
      box(brush, 'rgba(255, 255, 255, 0.34)', right - 12 - glint, top + 3 + glint, 2, 1)
      box(brush, 'rgba(255, 255, 255, 0.2)', right - 6 - glint, top + 5 + glint, 4, 1)
    }
    box(brush, PLUM, left - 1, floorFront + 1, right - left + 2, 1)
    box(brush, '#4A4170', 0, floorFront + 2, width, height)
    box(brush, '#6A6096', 0, floorFront + 2, width, 1)
    const tall = Math.min(14, height - floorFront - 5)
    if (tall < 6)
      return
    // The drawer, open when there is something in it.
    outlined(brush, isWon ? '#1D1530' : PINK.shade, left + 1, floorFront + 4, 26, tall)
    if (!isWon)
      box(brush, PINK.main, left + 2, floorFront + 5, 24, 2)
    for (const [index, colour] of [CORAL, YELLOW, '#5BE0A0'].entries())
      roundThing(brush, colour, right - 12 - index * 11, floorFront + 4 + Math.max(0, Math.floor((tall - 7) / 2)), 8, 7)
  })
}

const BEAR = [
  '.KKK......KKK.',
  'KBBBKKKKKKBBBK',
  'KBPBBBBBBBBPBK',
  '.KBBBBBBBBBBK.',
  '.KBBKBBBBKBBK.',
  '.KBBBBBBBBBBK.',
  '.KBBBWWWWBBBK.',
  '.KBBBWKKWBBBK.',
  '..KBBWWWWBBK..',
  '.KKKBBBBBBKKK.',
  'KBBKBWWWWBKBBK',
  'KbBKBWWWWBKBbK',
  '.KKBBWWWWBBKK.',
  '.KbbbKKKKbbbK.',
  '..KKK....KKK..',
]
export const paintBear = () => picture(14, 15, brush => stamp(brush, BEAR, { K: PLUM, B: '#C98B56', b: '#A2683A', W: '#F2D9B0', P: '#E9A9A0' }))

/** A soft dark patch under something standing on the floor, or hanging over it. */
export const under = (brush: Brush, x: number, y: number, wide: number, strength: number) => oval(brush, `rgba(32, 18, 58, ${strength})`, x - Math.floor(wide / 2), y - 2, wide, 5)

/** Four corners on the floor: this is what the claw would close on. */
export function marks(brush: Brush, x: number, y: number, isMiddle: boolean) {
  const colour = isMiddle ? '#5BE0A0' : '#FFE08A'
  for (const side of [-1, 1]) {
    for (const [top, tall] of [[y - 14, 1], [y - 14, 4], [y + 2, 1], [y - 1, 4]] as const) {
      const wide = tall === 1 ? 4 : 1
      box(brush, colour, side < 0 ? x - 10 : x + 10 - wide, top, wide, tall)
    }
  }
}

/** The beam that goes back and forward, with the little truck that goes along it. */
export function beam(brush: Brush, left: number, right: number, y: number, truck: number) {
  box(brush, PLUM, left, y - 1, right - left, 5)
  box(brush, STEEL.main, left, y, right - left, 3)
  box(brush, STEEL.light, left, y, right - left, 1)
  outlined(brush, CORAL, truck - 7, y - 3, 14, 8)
  box(brush, '#F78E7C', truck - 6, y - 2, 12, 1)
  box(brush, CREAM, truck - 1, y, 2, 2)
}

export type Fingers = 'open' | 'shut'
/** From the top of the claw to the tips of its fingers. */
export const CLAW_TALL = 18

/** The claw, by the middle of its top. The finger at the front is the one you made, and it shows if it did not come out well. */
export function claw(brush: Brush, x: number, top: number, fingers: Fingers, isPoor: boolean) {
  const reach = fingers === 'shut' ? [[-8, 11], [-5, 17]] : [[-9, 10], [-10, 16]]
  for (const side of [-1, 1]) {
    const [knuckle, tip] = reach as [[number, number], [number, number]]
    finger(brush, STEEL.main, [[side * 3, 5], [side * knuckle[0], knuckle[1]], [side * tip[0], tip[1]]], x, top)
  }
  outlined(brush, STEEL.main, x - 6, top, 12, 7)
  box(brush, STEEL.light, x - 5, top + 1, 10, 1)
  box(brush, STEEL.shade, x - 5, top + 5, 10, 1)
  const down = fingers === 'shut' ? 12 : 14
  finger(brush, CORAL, isPoor ? [[0, 6], [1, 9], [4, 11], [6, down]] : [[0, 6], [0, down]], x, top)
}

function finger(brush: Brush, colour: string, bends: readonly (readonly [number, number])[], x: number, y: number) {
  const joined = (tone: string, thick: number) => bends.slice(1).forEach(([toX, toY], index) =>
    line(brush, tone, x + bends[index]![0] - Math.floor(thick / 2), y + bends[index]![1], x + toX - Math.floor(thick / 2), y + toY, thick))
  joined(PLUM, 4)
  joined(colour, 2)
}

/** The string it all hangs on. */
export function cable(brush: Brush, fromX: number, fromY: number, toX: number, toY: number) {
  line(brush, PLUM, fromX, fromY, toX, toY, 2)
  line(brush, '#8B83B0', fromX, fromY, toX, toY)
}

/** Dots from the claw to the floor. It is hard to see how far back a thing is through glass. */
export function plumb(brush: Brush, x: number, from: number, to: number) {
  for (let y = from; y < to; y += 4)
    box(brush, 'rgba(255, 255, 255, 0.7)', x, y, 1, 2)
}

/** What you have won, twice its size, on a card. 42 by 38. */
export function paintWonCard(prize: string) {
  return picture(42, 38, (brush) => {
    outlined(brush, CREAM, 0, 0, 42, 38)
    box(brush, '#FFFFFF', 1, 1, 40, 2)
    box(brush, '#D8C9AC', 1, 35, 40, 2)
    brush.drawImage(icon(prize), 7, 5, 28, 28)
  })
}
