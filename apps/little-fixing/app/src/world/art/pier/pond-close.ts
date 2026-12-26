import type { Brush } from '../paint'
import { icon } from '../icons'
import { write, writeMiddle } from '../kit/letters'
import { oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, mirrored, outlined, picture, PLUM, stamp, YELLOW } from '../paint'

/** Hook a duck, close up: the tub, the ducks with their rings on, the hook, and the underneath of one. */

/** Where the tub is in the picture, and how big. `x` and `y` are the middle of the water, and `wide` and `deep` half its size. */
export interface Tub {
  width: number
  height: number
  x: number
  y: number
  wide: number
  deep: number
  /** How much of its front you can see under the rim. */
  skirt: number
}

const WATER = { face: '#3FA3C4', far: '#2F8FB2', lit: '#7FD0E4', foam: '#C9EEF6' } as const
const TENT = ['#5A5280', '#6B6399'] as const
const PLANKS = ['#B98F55', '#AD8349', '#C29A61'] as const
const SKIRT = 8

/** Everything that keeps still: the tent, today’s prizes on their shelf when there is room for one, and the tub with the water in it. */
export function paintPondBehind(tub: Tub, prizes: readonly { number: number, icon: string }[]) {
  const { width, height, x, y, deep } = tub
  return picture(width, height, (brush) => {
    const floor = y - Math.round(deep * 0.35)
    for (let left = x % 14 - 14; left < width; left += 14)
      box(brush, TENT[Math.abs(Math.round((left - x) / 14)) % 2]!, left, 0, 14, floor)
    for (let row = 0; floor + row * 7 < height; row++) {
      box(brush, PLANKS[row % 3]!, 0, floor + row * 7, width, 7)
      box(brush, '#8A5A3C', 0, floor + row * 7 + 6, width, 1)
      box(brush, '#8A5A3C', (row * 53 + 20) % width, floor + row * 7, 1, 7)
    }
    awning(brush, width)
    const room = y - deep - 32
    if (room >= 30)
      sign(brush, x, Math.min(18, 10 + Math.floor((room - 30) / 4)))
    if (room >= 74)
      shelf(brush, x, Math.round(38 + (room - 38) / 2) + 12, prizes)
    tubAndWater(brush, tub)
  })
}

/** Along the top, with a bulb on every other scallop. */
function awning(brush: Brush, width: number) {
  box(brush, PLUM, 0, 0, width, 5)
  for (let left = 0, scallop = 0; left < width; left += 12, scallop++) {
    box(brush, PLUM, left, 0, 12, 7)
    box(brush, PLUM, left + 1, 7, 10, 1)
    box(brush, scallop % 2 === 0 ? CORAL : CREAM, left + 1, 0, 11, 5)
    box(brush, scallop % 2 === 0 ? CORAL : CREAM, left + 2, 5, 8, 2)
    if (scallop % 2 === 1)
      box(brush, YELLOW, left + 5, 3, 2, 2)
  }
}

const TITLE_WIDE = 100

function sign(brush: Brush, x: number, top: number) {
  outlined(brush, CREAM, x - TITLE_WIDE / 2, top, TITLE_WIDE, 18)
  box(brush, YELLOW, x - TITLE_WIDE / 2 + 1, top + 1, TITLE_WIDE - 2, 2)
  box(brush, YELLOW, x - TITLE_WIDE / 2 + 1, top + 15, TITLE_WIDE - 2, 2)
  const words = picture(50, 5, small => writeMiddle(small, 'Hook a duck', 0, 0, 50, PLUM))
  brush.drawImage(words, x - 50, top + 4, 100, 10)
}

/** What each number wins, stood on a shelf over its number. */
function shelf(brush: Brush, x: number, floor: number, prizes: readonly { number: number, icon: string }[]) {
  const pitch = 24
  const left = x - Math.floor(prizes.length * pitch / 2)
  outlined(brush, '#8A5A3C', left - 4, floor, prizes.length * pitch + 8, 11)
  box(brush, '#B87A52', left - 3, floor + 1, prizes.length * pitch + 6, 2)
  prizes.forEach(({ number, icon: id }, place) => {
    const middle = left + place * pitch + pitch / 2
    brush.drawImage(icon(id), middle - 7, floor - 13)
    write(brush, String(number), middle - 1, floor + 4, CREAM)
  })
}

function tubAndWater(brush: Brush, { x, y, wide, deep, skirt }: Tub) {
  const [left, top] = [x - wide, y - deep]
  for (let across = 0; across < wide * 2; across++) {
    const lean = (across + 0.5 - wide) / wide
    const under = y + Math.round(Math.sqrt(1 - lean * lean) * deep)
    const isEdge = across === 0 || across === wide * 2 - 1
    box(brush, 'rgba(32, 18, 58, 0.3)', left + across, under + skirt, 1, 4)
    box(brush, PLUM, left + across, y, 1, under - y + skirt)
    if (!isEdge) {
      box(brush, Math.floor((across + SKIRT / 2) / SKIRT) % 2 === 0 ? CORAL : CREAM, left + across, y, 1, under - y + skirt - 1)
      box(brush, 'rgba(32, 18, 58, 0.18)', left + across, under + 1, 1, 3)
    }
  }
  roundThing(brush, '#FFFFFF', left, top, wide * 2, deep * 2)
  roundThing(brush, '#C9D3DF', left + 3, top + 3, wide * 2 - 6, deep * 2 - 5)
  oval(brush, WATER.far, left + 5, top + 5, wide * 2 - 10, deep * 2 - 9)
  oval(brush, WATER.face, left + 6, top + 8, wide * 2 - 12, deep * 2 - 13)
}

/** A little light on the water, this wide. */
export const glint = (brush: Brush, x: number, y: number, wide: number, isBright = false) => box(brush, isBright ? WATER.foam : WATER.lit, x, y, wide, 1)

/** Where something came down in the water, spreading out: `share` goes from 0 to 1. */
export function ripple(brush: Brush, x: number, y: number, share: number) {
  const wide = 6 + Math.round(share * 16)
  const tall = 2 + Math.round(share * 5)
  for (const [across, down, long] of [[-wide / 2 + 2, -tall / 2, wide - 4], [-wide / 2 + 2, tall / 2, wide - 4]] as const)
    box(brush, WATER.foam, Math.round(x + across), Math.round(y + down), long, 1)
  for (const side of [-1, 1])
    box(brush, WATER.foam, Math.round(x + side * wide / 2), Math.round(y - tall / 2 + 1), 1, Math.max(1, tall - 1))
}

/** Where on the water the hook will come down. */
export function hookShadow(brush: Brush, x: number, y: number) {
  oval(brush, 'rgba(20, 40, 80, 0.36)', x - 6, y - 2, 12, 4)
}

const AFLOAT = [
  '...KKKK.......',
  '..KAYYYK......',
  '.KAYYYYYK.....',
  'OOYKYYYYK...K.',
  'OOOYYYYYK..KYK',
  '.OKYYYYYKKKYYK',
  '..KYYYYYYYYYYK',
  '..KYYYjjjYYYYK',
  '..KYYYYYYYYYK.',
  '...jjjjjjjjj..',
]
const DUCK_INK = { K: PLUM, Y: '#FFD23F', A: '#FFEFA8', j: '#E0A21E', O: '#EE7F3B' }
/** How far along the duck its head is, and how high its ring stands over the water. */
const HEAD = 5
const RING = { wide: 9, tall: 8 }
/** From the water up to the middle of a ring. */
export const RING_UP = 13

function ringPicture(colour: string) {
  return picture(RING.wide, RING.tall, brush => stamp(brush, [
    '..KKKKK..',
    '.KRRRRRK.',
    'KRRKKKRRK',
    'KRK...KRK',
    'KRK...KRK',
    'KRRKKKRRK',
    '.KRRRRRK.',
    '..KKKKK..',
  ], { K: PLUM, R: colour }))
}

/** One of the ducks, painted once each way round, with its ring on its head. `float` puts the middle of that ring over `x`. */
export function createAfloat() {
  const rings = [ringPicture(CORAL), ringPicture('#FFFFFF')]
  const left = picture(14, 10, brush => stamp(brush, AFLOAT, DUCK_INK))
  const right = mirrored(left)
  return (brush: Brush, x: number, water: number, { isGoingRight, number }: { isGoingRight: boolean, number: number }) => {
    brush.drawImage(isGoingRight ? right : left, isGoingRight ? x - 14 + HEAD + 1 : x - HEAD, water - 9)
    brush.drawImage(rings[number % 2]!, x - 4, water - RING_UP - 4)
  }
}

const HOOK = [
  '...KKK.',
  '...KCK.',
  '...KCK.',
  '...KcK.',
  'KK.KcK.',
  'KCKKcK.',
  'KCCCcK.',
  '.KcccK.',
  '..KKK..',
]
const STEEL = { K: PLUM, C: '#EEF2F6', c: '#A9B4C0' }

/** The hook on its string, with the bottom of it at `x` and `bottom`, from the end of a pole that comes in from the right. */
export function createHook(width: number) {
  const hook = picture(7, 9, brush => stamp(brush, HOOK, STEEL))
  return (brush: Brush, x: number, bottom: number, tip: { x: number, y: number }) => {
    pole(brush, tip, width)
    const top = bottom - 8
    for (let y = tip.y; y < top; y++)
      box(brush, '#FFFFFF', Math.round(tip.x + (x - tip.x) * (y - tip.y) / Math.max(1, top - tip.y)), y, 1, 1)
    brush.drawImage(hook, x - 3, top)
  }
}

/** Striped, as they always are, and thinner at the far end. */
function pole(brush: Brush, tip: { x: number, y: number }, width: number) {
  for (let x = tip.x; x < width; x++) {
    const along = x - tip.x
    const y = tip.y + Math.round(along * 0.22)
    const thick = along > 34 ? 3 : 2
    box(brush, PLUM, x, y - 1, 1, thick + 2)
    box(brush, Math.floor(along / 9) % 2 === 0 ? CREAM : CORAL, x, y, 1, thick)
  }
  box(brush, PLUM, tip.x - 1, tip.y - 1, 2, 3)
}

const UNDER = { wide: 34, tall: 28 }
/** How big the card is that shows what you have won. */
export const SHOWN = { wide: 96, tall: 38 }

/** What you have won: the underneath of the duck, with its number, and what that number wins. 96 by 38. */
export function paintShown(number: number, prize: string) {
  return picture(SHOWN.wide, SHOWN.tall, (brush) => {
    outlined(brush, CREAM, 0, 0, SHOWN.wide, SHOWN.tall)
    box(brush, '#FFFFFF', 1, 1, SHOWN.wide - 2, 2)
    box(brush, '#D8C9AC', 1, SHOWN.tall - 3, SHOWN.wide - 2, 2)
    underneath(brush, 7, 5, number)
    for (let step = 0; step < 4; step++)
      box(brush, PLUM, 47 + step, 15 + step, 2, 8 - step * 2)
    brush.drawImage(icon(prize), 59, 5, 28, 28)
  })
}

/** Turned over: flat, round and yellow, with two feet that have never touched anything, and a number in a white spot. */
function underneath(brush: Brush, x: number, y: number, number: number) {
  roundThing(brush, '#FFD23F', x, y, UNDER.wide, UNDER.tall)
  oval(brush, '#E0A21E', x + 4, y + UNDER.tall - 7, UNDER.wide - 8, 4)
  roundThing(brush, '#FFFFFF', x + 8, y + 3, 18, 21)
  const digit = picture(3, 5, small => write(small, String(number), 0, 0, PLUM))
  brush.drawImage(digit, x + 13 + (number === 1 ? 1 : 0), y + 6, 9, 15)
}
