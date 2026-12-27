import type { Brush } from '../../paint'
import { asEvergreen, dressNow, SNOW, snowNow } from '../../kit/months'
import { oval } from '../../kit/shapes'
import { isInLeaf } from '../../kit/trees'
import { box, picture, scatter } from '../../paint'
import { bridge, stages } from './crossings'
import { SHORE, STREAM } from './layout'

/** The mill pond. It is as flat as a page until the wheel turns, and then all of it goes gently one way. */

const WATER = { deep: '#3E8C8E', dark: '#35797F', streak: '#55A5A2', shine: '#CDEDE0', edge: '#2A5F68' }
/** With a skin on it. Osk goes out and breaks it, very politely. */
const ICE = { face: '#CFE4EC', light: '#EDF7FA', crack: '#9DC1D0' }

const [TOP, BOTTOM] = [SHORE[0][0], SHORE.at(-1)![0]]
const LEFT = Math.min(...SHORE.map(([, left]) => left)) - 4
const RIGHT = Math.max(...SHORE.map(([, , right]) => right)) + 4
/** The water has a picture to itself, with the stream on the end of it, down to the bottom of everything. */
export const WATER_PICTURE = { x: LEFT, y: TOP - 4, width: RIGHT - LEFT, height: 464 - TOP + 4 }

/** Both banks at this row. They wander a little, and always in the same places. */
export function banksAt(y: number): { left: number, right: number } {
  if (y >= BOTTOM)
    return { left: STREAM.left + Math.round(Math.sin(y / 9)), right: STREAM.right + Math.round(Math.sin(y / 7 + 2)) }
  const next = SHORE.findIndex(([row]) => row > y)
  const [fromY, fromLeft, fromRight] = SHORE[Math.max(0, next - 1)]!
  const [toY, toLeft, toRight] = SHORE[Math.max(0, next)]!
  const share = toY === fromY ? 0 : (y - fromY) / (toY - fromY)
  const wander = Math.round(1.4 * Math.sin(y / 5) + scatter(Math.floor(y / 3), 7, 471))
  return { left: Math.round(fromLeft + (toLeft - fromLeft) * share) + wander, right: Math.round(fromRight + (toRight - fromRight) * share) - wander }
}

/** The mud round it, for the ground: a row at a time, a bit further out than the water. */
export function pondEdge(brush: Brush) {
  for (const [out, colour] of [[6, '#5FA952'], [4, '#A08A5E'], [2, '#C8B583']] as const) {
    for (let y = TOP - out; y < 470; y++) {
      const { left, right } = banksAt(Math.max(TOP, y))
      const near = Math.max(0, TOP - y)
      box(brush, colour, left - out + near * 5, y, right - left + out * 2 - near * 10, 1)
    }
  }
}

/** Streaks slide along between the frames: hardly at all while it is waiting, and all one way once it is going somewhere. */
const DRIFT = { still: [0, 1, 2, 1], going: [0, 9, 18, 27] }
const APART = 36

/** One frame of four, `still` or `going`. */
export function paintWater(look: string) {
  const [state, frame] = look.split('/') as [keyof typeof DRIFT, string]
  const { x, y: above, width, height } = WATER_PICTURE
  const slide = DRIFT[state][Number(frame)]!
  return picture(width, height, (brush) => {
    brush.translate(-x, -above)
    const isFrozen = snowNow() === 2
    for (let y = TOP; y < above + height; y++) {
      const { left, right } = banksAt(y)
      box(brush, WATER.edge, left - 1, y, right - left + 2, 1)
      box(brush, y < TOP + 9 ? WATER.dark : WATER.deep, left, y, right - left, 1)
      // The bank throws a bit of shade on it, on the side the sun comes from.
      box(brush, WATER.dark, left, y, 3, 1)
      streaks(brush, y, left + 3, right - 2, slide)
    }
    if (isFrozen)
      skin(brush)
    else
      lilies(brush)
    stages(brush)
    bridge(brush)
  })
}

function streaks(brush: Brush, y: number, left: number, right: number, slide: number) {
  if (y % 4 !== 1)
    return
  for (let cell = Math.floor(left / APART) - 1; cell * APART < right; cell++) {
    const roll = scatter(cell, y, 473)
    if (roll > 0.6)
      continue
    const start = cell * APART + (Math.floor(scatter(cell, y, 474) * 26) + slide) % APART
    const long = 5 + Math.floor(scatter(cell, y, 475) * 12)
    const [from, to] = [Math.max(left, start), Math.min(right, start + long)]
    if (to > from)
      box(brush, roll < 0.07 ? WATER.shine : roll < 0.38 ? WATER.streak : WATER.dark, from, y, to - from, 1)
  }
}

/** Ice in from both sides, and a clear way across the middle for the ferry. */
function skin(brush: Brush) {
  for (let y = TOP; y < 320; y++) {
    const { left, right } = banksAt(y)
    const isLane = y > 168 && y < 214
    const deep = isLane ? 5 : Math.round(34 + 12 * Math.sin(y / 11) + scatter(Math.floor(y / 2), 1, 477) * 5)
    const whole = !isLane && (y < 120 || y > 268)
    const spans = whole ? [[left, right]] : [[left, left + deep], [right - deep, right]]
    for (const [from, to] of spans as [number, number][]) {
      box(brush, ICE.crack, from, y, to - from, 1)
      box(brush, ICE.face, from + 1, y, to - from - 2, 1)
      if (y % 7 === 2)
        box(brush, ICE.light, from + 4 + Math.floor(scatter(y, 3, 479) * 20), y, 14, 1)
    }
  }
  for (const [x, y] of [[260, 96], [390, 84], [330, 110], [300, 280], [380, 276]] as const) {
    box(brush, SNOW.top, x, y, 18, 2)
    box(brush, SNOW.face, x + 3, y + 2, 11, 1)
  }
}

/** The pads by the near bank are what the frogs sit on. The frogs are sprites, when they are in. */
export const PADS = [[276, 288], [291, 294], [304, 286], [317, 292], [331, 287], [345, 294], [357, 287], [371, 292], [386, 287], [298, 277], [350, 277], [324, 279]] as const
const FAR_PADS = [[246, 76], [258, 84], [408, 74], [396, 82], [420, 86], [234, 238], [246, 246], [438, 226], [428, 236]] as const

function lilies(brush: Brush) {
  if (!isInLeaf())
    return
  const isWarm = ['May', 'June', 'July', 'August'].includes(dressNow().month)
  asEvergreen(() => {
    for (const [x, y] of [...PADS, ...FAR_PADS]) {
      oval(brush, '#2A5F68', x - 1, y, 13, 7)
      oval(brush, '#2F8A57', x, y, 11, 6)
      oval(brush, '#48B06E', x + 1, y + 1, 8, 3)
      // The slice that is always missing.
      box(brush, WATER.deep, x + 5, y + 4, 2, 2)
    }
  })
  if (!isWarm)
    return
  for (const [index, [x, y]] of FAR_PADS.entries()) {
    if (index % 2 === 1)
      continue
    box(brush, '#F093B4', x + 3, y - 1, 5, 3)
    box(brush, '#FFFFFF', x + 4, y - 2, 3, 2)
    box(brush, '#FFE08A', x + 5, y - 1, 1, 1)
  }
}
