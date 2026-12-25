import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { line, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { paintVisitor } from '../people'
import { DECK, WHEEL } from './layout'

/**
 * The big wheel, close to. It stands in the sea with its bottom behind the edge of the planks, and goes out of the top of
 * the screen. The rim and the spokes are one picture that comes round every tenth of a turn; the ten cars are ten more.
 */

export const CARS = 10
/** Steps from one car's place to the next. */
export const STEPS = 16
const COLOURS = [TEAL, '#6F86E0', '#C2406B', CORAL, YELLOW]
const DARKS = ['#1E7470', '#4656B0', '#8E2A50', '#B23F3A', '#C98622']

const BULBS = [CORAL, '#FFFFFF', YELLOW, '#8FDFCC', '#FFFFFF']

/** The rim's picture: its middle, and how much of it is above the planks. */
const HALF = WHEEL.reach + 5
export const RIM = { x: WHEEL.x - HALF, width: HALF * 2, height: DECK.top + 2 - WHEEL.y + HALF, feet: DECK.top + 2 }

const onRim = (angle: number, reach: number) => ({ x: Math.round(HALF + Math.sin(angle) * reach), y: Math.round(HALF - Math.cos(angle) * reach) })

/** Where a car hangs from, `turn` steps on, from the map's first tile. */
export function carAt(car: number, turn: number) {
  const angle = (car + turn / STEPS) / CARS * Math.PI * 2
  return { x: Math.round(WHEEL.x + Math.sin(angle) * WHEEL.reach), y: Math.round(WHEEL.y - Math.cos(angle) * WHEEL.reach) }
}

export function paintRim(turn: number) {
  return picture(RIM.width, RIM.height, (brush) => {
    const spokes = Array.from({ length: CARS }, (_, spoke) => (spoke + turn / STEPS) / CARS * Math.PI * 2)
    ring(brush, WHEEL.reach - 12, '#B5505E', 1, 3)
    for (const angle of spokes) {
      const { x, y } = onRim(angle, WHEEL.reach)
      line(brush, PLUM, HALF - 1, HALF - 1, x - 1, y - 1, 3)
      line(brush, '#CFC6DC', HALF, HALF, x, y)
    }
    ring(brush, WHEEL.reach, PLUM, 6)
    ring(brush, WHEEL.reach, '#F1EAF6', 4)
    ring(brush, WHEEL.reach - 1, '#B9AED0', 1)
    for (let bulb = 0; bulb < CARS * 5; bulb++) {
      const { x, y } = onRim((bulb / 5 + turn / STEPS) / CARS * Math.PI * 2, WHEEL.reach)
      box(brush, BULBS[bulb % 5]!, x - 1, y - 1, 3, 3)
    }
    legs(brush)
    roundThing(brush, '#C98622', HALF - 11, HALF - 11, 23, 23)
    roundThing(brush, YELLOW, HALF - 9, HALF - 9, 19, 19)
    roundThing(brush, CREAM, HALF - 4, HALF - 4, 9, 9)
  })
}

/** Dots all the way round. `apart` leaves out all but one in so many. */
function ring(brush: Brush, reach: number, colour: string, thick: number, apart = 1) {
  for (let step = 0; step < 720; step++) {
    if (Math.floor(step / 3) % apart !== 0)
      continue
    const { x, y } = onRim(step / 720 * Math.PI * 2, reach)
    box(brush, colour, x - Math.floor(thick / 2), y - Math.floor(thick / 2), thick, thick)
  }
}

function legs(brush: Brush) {
  for (const [out, colour, light] of [[-34, '#33456E', '#4F6FA8'], [34, '#33456E', '#4F6FA8']] as const) {
    line(brush, PLUM, HALF - 3, HALF, HALF + out - 3, RIM.height, 8)
    line(brush, colour, HALF - 2, HALF, HALF + out - 2, RIM.height, 6)
    line(brush, light, HALF - 2, HALF, HALF + out - 2, RIM.height, 1)
  }
}

/** One car, 23 by 22, hanging from the middle of its top. Some of them have somebody in. */
export function paintCar(car: number) {
  return picture(23, 22, (brush) => {
    const colour = COLOURS[car % 5]!
    const dark = DARKS[car % 5]!
    box(brush, PLUM, 1, 6, 21, 10)
    box(brush, '#EDE6F4', 3, 6, 17, 7)
    if (car % 5 !== 1) {
      // From the eyes up, looking out.
      const head = paintVisitor(car).down.stand
      brush.drawImage(head, 0, 5, 14, 8, car % 2 === 0 ? 2 : 7, 6, 14, 8)
    }
    outlined(brush, colour, 0, 12, 23, 10)
    box(brush, 'rgba(255, 255, 255, 0.4)', 1, 13, 21, 1)
    box(brush, dark, 1, 18, 21, 3)
    box(brush, '#FFF3DC', 9, 15, 5, 3)
    outlined(brush, colour, 1, 0, 21, 7)
    box(brush, 'rgba(255, 255, 255, 0.4)', 2, 1, 19, 1)
    box(brush, dark, 2, 4, 19, 2)
    box(brush, PLUM, 10, 0, 3, 2)
  })
}

/** Its bulbs after dark, round the part you can see. Two frames. */
export function paintRimLit(frame: number) {
  return picture(RIM.width, RIM.height, (brush) => {
    for (let bulb = 0; bulb < 60; bulb++) {
      const { x, y } = onRim(bulb / 60 * Math.PI * 2, WHEEL.reach)
      if ((bulb + frame) % 2 === 0)
        box(brush, ['#FFF3C4', '#FF9A86', '#FFD98A', '#9BE6D4'][Math.floor(bulb / 2) % 4]!, x - 1, y - 1, 3, 3)
    }
    roundThing(brush, '#FFD98A', HALF - 7, HALF - 7, 15, 15)
    box(brush, '#FFFBE8', HALF - 3, HALF - 3, 7, 7)
  })
}

/** The way on: two steps, a red rope, and a board with an arrow, 50 by 34. */
export function paintSteps() {
  return picture(50, 34, (brush) => {
    shade(brush, 0, 30, 50, 4)
    outlined(brush, '#A2683A', 2, 16, 46, 10)
    box(brush, '#D6995E', 3, 17, 44, 6)
    box(brush, '#E9B479', 3, 17, 44, 1)
    outlined(brush, '#8A5A3C', 8, 24, 34, 8)
    box(brush, '#C98B56', 9, 25, 32, 4)
    box(brush, '#E9B479', 9, 25, 32, 1)
    for (const x of [1, 44]) {
      outlined(brush, YELLOW, x, 4, 5, 24)
      box(brush, '#FFE08A', x + 1, 5, 1, 21)
      roundThing(brush, CORAL, x - 1, 0, 7, 7)
    }
    outlined(brush, '#33456E', 9, 1, 32, 13)
    box(brush, '#4F6FA8', 10, 2, 30, 1)
    writeMiddle(brush, 'wheel', 9, 5, 32, '#FFE08A')
  })
}
