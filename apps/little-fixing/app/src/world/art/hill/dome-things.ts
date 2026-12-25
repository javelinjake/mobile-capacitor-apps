import type { Brush } from '../paint'
import { mug } from '../kit/cupboards'
import { clock, starMap } from '../kit/wall-things'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from '../paint'

/** What Ida lives with: a map of the stars, some cups, and a drawer. */

const MAP = { wide: 60, tall: 46 }

/** The star map, 60 by 58. It hangs by one corner until it has its pins, and then `look` is which stars are joined up: 0 none, 1 to 3. */
export function paintStarMap(look: string) {
  return picture(MAP.wide, MAP.tall + 14, (brush) => {
    // The cork it is meant to be on.
    outlined(brush, '#A2784A', 0, 0, MAP.wide, MAP.tall)
    box(brush, '#C48F5C', 2, 2, MAP.wide - 4, MAP.tall - 4)
    for (let hole = 0; hole < 40; hole++)
      box(brush, '#9A6B40', 4 + Math.floor(scatter(hole, 1, 691) * 52), 4 + Math.floor(scatter(hole, 2, 691) * 38), 1, 1)
    if (look === 'broken') {
      hanging(brush)
      return
    }
    starMap(brush, 6, 6, { pins: 40 })
    joined(brush, Number(look))
  })
}

/** By its last good corner, and folded over at the other. */
function hanging(brush: Brush) {
  const sheet = picture(48, 34, own => starMap(own, 0, 0, { pins: 0 }))
  for (let x = 0; x < 48; x++)
    brush.drawImage(sheet, x, 0, 1, 34, 6 + Math.round(x * 0.9), 5 + Math.round((x / 48) ** 1.4 * 17), 1, 34)
  outlined(brush, YELLOW, 6, 5, 4, 4)
  // The corner that has let go, with its pale back showing.
  for (let fold = 0; fold < 9; fold++)
    box(brush, fold === 8 ? PLUM : '#F4EFE0', 49 - fold, 21 + fold, fold + 1, 1)
}

/** Orion, a dog, and near the edge, a digger. */
const SHAPES: readonly (readonly (readonly [number, number])[])[] = [
  [[11, 8], [15, 14], [20, 14], [24, 8], [20, 14], [22, 22], [12, 23], [15, 14]],
  [[28, 26], [30, 20], [38, 20], [40, 26], [38, 20], [42, 16], [46, 17]],
  [[34, 34], [44, 34], [44, 30], [34, 30], [34, 34], [38, 30], [42, 25], [48, 28], [47, 31]],
]

function joined(brush: Brush, which: number) {
  const points = SHAPES[which - 1]
  points?.forEach(([x, y], index) => {
    const next = points[index + 1]
    if (next)
      thread(brush, x + 2, y + 2, next[0] + 2, next[1] + 2)
  })
  points?.forEach(([x, y], index) => outlined(brush, [CORAL, YELLOW, '#48BDAA'][index % 3]!, x + 1, y + 1, 3, 3))
}

function thread(brush: Brush, fromX: number, fromY: number, toX: number, toY: number) {
  const long = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY))
  for (let along = 0; along <= long; along++)
    box(brush, '#FFFDF4', Math.round(fromX + (toX - fromX) * along / long), Math.round(fromY + (toY - fromY) * along / long), 1, 1)
}

const CUPS = [CORAL, TEAL, YELLOW, '#F093B4']

/** A rail with four hooks, 44 by 16, and as many cups on it as there are people who come up. The last one is small. */
export function paintCups(count: number) {
  return picture(46, 18, (brush) => {
    outlined(brush, '#C99A5B', 0, 0, 46, 5)
    box(brush, '#E3BC7E', 1, 1, 44, 1)
    for (let hook = 0; hook < 4; hook++) {
      const x = 3 + hook * 11
      box(brush, PLUM, x + 3, 4, 1, 3)
      if (hook >= count)
        continue
      const isSmall = hook === 3
      if (isSmall)
        outlined(brush, CUPS[hook]!, x + 1, 7, 6, 6)
      else
        mug(brush, CUPS[hook]!, x, 7, true)
      // Hers is chipped where a thumb goes, and yours still have the price on.
      if (hook === 0)
        box(brush, PLUM, x + 1, 7, 2, 1)
      else if (!isSmall)
        box(brush, CREAM, x + 2, 11, 3, 2)
    }
  })
}

/** Village time, and star time next to it, running four minutes ahead and thinking about it. 16 by 40. */
export function paintClocks(minute: number) {
  return picture(19, 40, (brush) => {
    const face = (y: number, at: number, rim: 'navy' | 'brass') => clock(brush, 0, y, { hours: Math.floor(at / 60) % 12, minutes: Math.floor(at) % 60, size: 19, rim })
    face(0, minute, 'brass')
    face(20, minute + 4, 'navy')
  })
}

/** The drawer with all the postcards in, 52 by 40, and it is quite a big drawer. */
export function paintPostcards() {
  return picture(52, 40, (brush) => {
    shade(brush, 0, 35, 52, 5, 0.3)
    outlined(brush, '#8A5A3C', 0, 2, 34, 36)
    box(brush, '#C98B62', 1, 3, 32, 5)
    box(brush, '#A2693F', 1, 8, 32, 1)
    for (let drawer = 0; drawer < 3; drawer++) {
      outlined(brush, '#A2693F', 2, 10 + drawer * 9, 30, 8)
      box(brush, '#C98B62', 3, 11 + drawer * 9, 28, 1)
      box(brush, YELLOW, 14, 13 + drawer * 9, 6, 2)
    }
    // A pile on top, tied with string, and a globe of the wrong planet.
    for (let card = 0; card < 4; card++)
      outlined(brush, ['#8FD6CC', '#FFE1B0', '#F4B7C6', '#C9CBF0'][card]!, 4 + card % 2, 1 - card + 2, 13, 4)
    box(brush, CORAL, 10, 0, 1, 6)
  })
}

/** The drawer that is out, 30 by 18, with the cat in it. Nine years of Mondays. */
export function paintDrawerOut() {
  return picture(30, 16, (brush) => {
    shade(brush, 0, 12, 30, 4, 0.3)
    outlined(brush, '#A2693F', 0, 4, 30, 11)
    box(brush, '#C98B62', 1, 5, 28, 1)
    box(brush, YELLOW, 12, 9, 6, 2)
    postcards(brush, 2, 0, 26)
  })
}

function postcards(brush: Brush, x: number, y: number, wide: number) {
  for (let card = 0; card * 3 < wide; card++) {
    const up = Math.floor(scatter(card, 1, 693) * 3)
    box(brush, PLUM, x + card * 3, y + up, 3, 5 - up)
    box(brush, ['#8FD6CC', '#FFE1B0', '#F4B7C6', '#C9CBF0', '#FFF8EA'][card % 5]!, x + card * 3, y + up + 1, 2, 4 - up)
  }
}

/** About gears, open on the arm of the chair, 12 by 6. The bookmark has not moved. */
export function paintBook() {
  return picture(12, 7, (brush) => {
    outlined(brush, '#2B8C7E', 0, 1, 12, 5)
    box(brush, '#FFF8EA', 1, 1, 10, 3)
    box(brush, '#C9B79A', 6, 1, 1, 3)
    box(brush, CORAL, 8, 0, 1, 6)
  })
}
