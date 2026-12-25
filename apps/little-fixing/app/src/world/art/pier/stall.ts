import type { Brush } from '../paint'
import { paintGull } from '../harbour/chips'
import { icon } from '../icons'
import { TONES } from '../kit/colours'
import { paintCounter } from '../kit/counters'
import { writeMiddle } from '../kit/letters'
import { hangs, line } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** Your stall: a table, an awning that would rather be somewhere else, and on Saturdays whatever is in the box. */

export const STALL_WIDE = 80
/** Two rows of them along the table. */
const A_ROW = 5
export const ON_SHOW = A_ROW * 2

/** `bare` until there is an awning. `open` on the evening itself, and any other time there is a card that says when that is. */
export type Table = 'bare' | 'open' | 'saturdays'

/** The table, 80 wide. `goods` are the ids of what is on it. With nothing to sell there is a cloth instead. */
export function paintTable(table: Table, goods: readonly string[] = []) {
  const on = goods.slice(0, ON_SHOW).map((id, index) => {
    const row = Math.floor(index / A_ROW)
    const inRow = Math.min(A_ROW, goods.length - row * A_ROW)
    return { what: icon(id), x: Math.round(STALL_WIDE / 2 - inRow * 7.5) + index % A_ROW * 15 + row * 3, y: 3 + row * 8 }
  })
  const counter = paintCounter({ wide: STALL_WIDE, front: 'honey', worktop: 'honey', on })
  return picture(counter.width, counter.height, (brush) => {
    brush.drawImage(counter, 0, 0)
    if (table === 'open' && goods.length === 0)
      niceCloth(brush)
    if (table !== 'saturdays')
      return
    const y = counter.height - 19
    line(brush, PLUM, 22, y - 4, 26, y)
    line(brush, PLUM, 57, y - 4, 53, y)
    outlined(brush, '#FFF3DC', 17, y, 46, 11)
    writeMiddle(brush, 'Saturdays', 17, y + 3, 46, '#B23F3A')
  })
}

/** Roses on it, and lace along the front. She has had it in a drawer for something. */
function niceCloth(brush: Brush) {
  const { light, main, shade: dark } = TONES.cream
  const { x, wide, tall } = { x: 4, wide: 72, tall: 21 }
  outlined(brush, main, x, 0, wide, tall)
  box(brush, light, x + 1, 1, wide - 2, 11)
  box(brush, dark, x + 1, 12, wide - 2, 1)
  box(brush, CORAL, x + 1, tall - 4, wide - 2, 1)
  for (let point = 0; point < wide; point += 8) {
    box(brush, PLUM, x + point, tall - 1, 8, 2)
    box(brush, PLUM, x + point + 1, tall + 1, 6, 2)
    box(brush, light, x + point + 1, tall - 2, 6, 3)
    box(brush, light, x + point + 2, tall + 1, 4, 1)
    box(brush, dark, x + point + 3, tall - 1, 2, 1)
  }
  for (let rose = 0; rose < 9; rose++) {
    const [left, top] = [x + 6 + rose * 7, rose % 2 === 0 ? 3 : 7]
    box(brush, TEAL, left - 1, top + 2, 5, 1)
    box(brush, CORAL, left, top, 3, 3)
    box(brush, YELLOW, left + 1, top + 1, 1, 1)
  }
}

export const AWNING = { width: 96, height: 98 }
const STRIPES = 8
const LEAN = 6

/** Where the cloth starts to hang once the peg at the right has split. Bex is to the left of it, and so is most of the table. */
const LOOSE = { from: 54, by: 24, flaps: 5 }

/**
 * Up on its poles, 96 by 98, and lower at the left, as if it is listening. Two frames of its edge in the wind. With a peg
 * split, that corner has come off its pole and flaps.
 */
export function paintAwningUp(frame: number, isPegSplit = false) {
  const loose = (x: number) => isPegSplit ? (Math.max(0, x - LOOSE.from) / (AWNING.width - LOOSE.from)) ** 2 * (LOOSE.by - frame * LOOSE.flaps) : 0
  return picture(AWNING.width, AWNING.height, (brush) => {
    for (const [top, bottom] of [[8, 12], [82, 84]] as const) {
      const from = isPegSplit && top === 82 ? 2 : 24
      line(brush, PLUM, top, from, bottom, 92, 5)
      line(brush, '#C98B56', top + 1, from + (from < 24 ? 1 : 0), bottom + 1, 91, 3)
      line(brush, '#E9B479', top + 1, from + (from < 24 ? 1 : 0), bottom + 1, 91)
    }
    // A peg at each corner, which is what all of it was waiting for.
    for (const x of isPegSplit ? [5] : [5, 87]) {
      line(brush, '#FFF3DC', x === 5 ? 9 : 86, 30, x, 93)
      outlined(brush, CORAL, x - 2, 90, 5, 7)
    }
    for (let x = 0; x < AWNING.width; x++) {
      const drop = Math.round((1 - x / AWNING.width) * LEAN + loose(x))
      const wide = AWNING.width / STRIPES
      const isEdge = x === 0 || x === AWNING.width - 1
      const isTeal = Math.floor(x / wide) % 2 === 0
      const hem = (x % wide < 1 || x % wide >= wide - 1 ? 1 : 3) + ((Math.floor(x / wide) + frame) % 2)
      box(brush, PLUM, x, drop, 1, 25 + hem + 1)
      if (isEdge)
        continue
      box(brush, isTeal ? TEAL : '#FFF3DC', x, drop + 1, 1, 24 + hem)
      box(brush, isTeal ? '#48BDAA' : '#FFFFFF', x, drop + 1, 1, 2)
      box(brush, isTeal ? '#1E7470' : '#D9C9B2', x, drop + 19, 1, 6 + hem)
    }
  })
}

/** Before the pegs: two poles, the cloth in a heap on the table, and a gull. The loose corner has ideas. */
export function paintAwningDown(frame: number) {
  return picture(AWNING.width, AWNING.height, (brush) => {
    for (const [top, bottom] of [[2, 12], [80, 84]] as const) {
      line(brush, PLUM, top, 38, bottom, 92, 5)
      line(brush, '#C98B56', top + 1, 38, bottom + 1, 91, 3)
      line(brush, '#E9B479', top + 1, 38, bottom + 1, 91)
    }
    shade(brush, 24, 64, 56, 4)
    fold(brush, 22, 53, 54, 0)
    fold(brush, 26, 46, 48, 1)
    fold(brush, 24, 40, 44, 0)
    // One corner over the edge, up and down.
    for (let x = 0; x < 18; x++) {
      const y = 58 + Math.round(Math.sin(x / 5) * 3) + hangs(x / 17, frame === 0 ? -2 : 2) - Math.round(frame * x / 3)
      box(brush, PLUM, 75 + x, y - 1, 1, 9)
      box(brush, Math.floor(x / 5) % 2 === 0 ? TEAL : '#FFF3DC', 75 + x, y, 1, 7)
    }
    brush.drawImage(paintGull(frame === 0 ? 'standing' : 'looking'), 40, 30)
  })
}

function fold(brush: Brush, x: number, y: number, wide: number, from: number) {
  outlined(brush, '#FFF3DC', x, y, wide, 10)
  for (let stripe = from; stripe * 6 < wide - 6; stripe += 2) {
    box(brush, TEAL, x + 1 + stripe * 6, y + 1, 6, 8)
    box(brush, '#48BDAA', x + 1 + stripe * 6, y + 1, 6, 1)
  }
  box(brush, 'rgba(32, 18, 58, 0.18)', x + 1, y + 7, wide - 2, 2)
}

/** A string of bulbs under the awning, for the evenings. The same place as the awning. */
export function paintAwningLit(frame: number) {
  return picture(AWNING.width, AWNING.height, (brush) => {
    for (let bulb = 0; bulb < 9; bulb++) {
      const x = 11 + bulb * 9
      const y = 32 + Math.round((1 - x / AWNING.width) * LEAN) + hangs(bulb / 8, 3)
      box(brush, (bulb + frame) % 2 === 0 ? ['#FFF3C4', '#FF9A86', '#9BE6D4', '#FFD98A'][bulb % 4]! : '#C9A86A', x, y, 3, 3)
    }
  })
}

/** Rock, with a name all the way through it: a barrow, 34 by 46. */
export function paintRock() {
  return picture(34, 46, (brush) => {
    shade(brush, 1, 42, 32, 4)
    for (const x of [3, 27]) {
      box(brush, PLUM, x, 6, 4, 34)
      box(brush, '#FFF3DC', x + 1, 6, 2, 34)
    }
    for (let stripe = 0; stripe < 6; stripe++) {
      box(brush, PLUM, stripe * 6 - (stripe > 0 ? 1 : 0), 1, 7, 11)
      box(brush, stripe % 2 === 0 ? CORAL : CREAM, stripe * 6, 1, 5, 10)
    }
    box(brush, PLUM, 0, 0, 34, 1)
    for (let stick = 0; stick < 6; stick++) {
      const x = 5 + stick * 4
      const top = 17 + (stick % 2) * 2
      const colour = ['#F79AC0', '#8FA3E8', '#48BDAA', '#F79AC0', YELLOW, '#8FA3E8'][stick]!
      box(brush, PLUM, x - 1, top - 1, 5, 12)
      box(brush, colour, x, top, 3, 11)
      box(brush, '#FFFFFF', x + 1, top, 1, 1)
      box(brush, CREAM, x, top + 4, 3, 2)
    }
    outlined(brush, '#4F6FD0', 1, 27, 32, 16)
    box(brush, '#7F97F2', 2, 28, 30, 1)
    outlined(brush, CREAM, 5, 30, 24, 10)
    writeMiddle(brush, 'Rock', 5, 33, 24, '#C2406B')
  })
}
