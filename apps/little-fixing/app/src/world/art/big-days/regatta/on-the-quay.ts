import type { Brush } from '../../paint'
import { hangs, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { floatToy, paintToy } from './toy-boats'

/** The Regatta as you walk up to it: six boats on one ring, a very small cup, and the chips. */

/** The picture, and where the post is along it. */
const [BOATS_WIDE, BOATS_TALL, POST] = [72, 72, 18]

/** Tied to one post, all pointing the same way for once. Yours comes out of your bag, so it is only there afterwards. */
export function paintBoatsOnThePost(isOver: boolean) {
  return picture(BOATS_WIDE, BOATS_TALL, (brush) => {
    const back = [['Fitz', 14], ['Dov', 37], ...(isOver ? [['wide', 58] as const] : [])] as const
    const front = [['Noor', 12], ['Wren', 35], ['Len', 57]] as const
    for (const [who, x] of back)
      afloat(brush, who, x, 32)
    for (const [who, x] of front)
      afloat(brush, who, x, 46)
    for (const [, x] of front)
      rope(brush, x, 46)
    oval(brush, 'rgba(32, 18, 58, 0.3)', POST - 1, 66, 14, 6)
    outlined(brush, '#5B6E8C', POST + 1, 57, 9, 13)
    box(brush, '#8FA0BC', POST + 3, 58, 2, 11)
    roundThing(brush, '#7486A6', POST - 1, 54, 13, 7)
    box(brush, '#E9D9BF', POST + 2, 62, 7, 2)
  })
}
/** From a boat to the post, with a bit of slack in it. */
function rope(brush: Brush, x: number, y: number) {
  for (let along = 0; along <= 1; along += 0.02)
    box(brush, '#E9D9BF', Math.round(x + (POST + 5 - x) * along), Math.round(y + (60 - y) * along) + hangs(along, 4), 1, 1)
}

function afloat(brush: Brush, who: Parameters<typeof paintToy>[0], x: number, y: number) {
  oval(brush, 'rgba(32, 18, 58, 0.3)', x - 14, y - 2, 28, 5)
  floatToy(brush, paintToy(who, 'in'), x, y)
  box(brush, 'rgba(255, 255, 255, 0.7)', x - 10, y + 1, 20, 1)
}

/** It is an egg cup, with handles. 9 by 11. */
function cup(brush: Brush, x: number, y: number) {
  outlined(brush, '#FFD36B', x + 1, y, 7, 6)
  box(brush, '#FFF1B8', x + 3, y + 1, 1, 4)
  box(brush, PLUM, x, y + 1, 1, 3)
  box(brush, PLUM, x + 8, y + 1, 1, 3)
  box(brush, PLUM, x + 3, y + 6, 3, 2)
  box(brush, YELLOW, x + 4, y + 5, 1, 3)
  outlined(brush, YELLOW, x + 1, y + 8, 7, 3)
}

/** On its own, for the top of your cupboard. */
export function paintCup() {
  return picture(11, 12, (brush) => {
    shade(brush, 1, 10, 9, 2)
    cup(brush, 1, 0)
  })
}

/** A stand with a velvet cloth on, much too big for it. */
export function paintCupStand(isEmpty: boolean) {
  return picture(18, 34, (brush) => {
    shade(brush, 0, 30, 18, 4, 0.3)
    outlined(brush, '#7A4FA8', 1, 13, 16, 20)
    box(brush, '#9A72C4', 2, 14, 14, 3)
    for (const fold of [5, 10, 14])
      box(brush, 'rgba(32, 18, 58, 0.25)', fold, 18, 1, 14)
    outlined(brush, YELLOW, 0, 12, 18, 4)
    if (!isEmpty)
      cup(brush, 5, 1)
  })
}

/** Last prize, with a ribbon on it, on a table of its own. */
export function paintChips(isEaten: boolean) {
  return picture(32, 36, (brush) => {
    shade(brush, 0, 32, 32, 4, 0.3)
    for (const leg of [2, 26])
      outlined(brush, '#A2683A', leg, 20, 4, 15)
    outlined(brush, '#D9A86C', 0, 16, 32, 6)
    box(brush, '#EFC78F', 1, 17, 30, 1)
    if (isEaten) {
      box(brush, CORAL, 9, 14, 12, 2)
      box(brush, CORAL, 19, 15, 3, 3)
      for (const grain of [5, 14, 24, 27])
        box(brush, '#FFFFFF', grain, 18, 1, 1)
      return
    }
    for (const [x, tall] of [[8, 9], [11, 13], [14, 10], [17, 14], [20, 11], [22, 8]] as const) {
      box(brush, PLUM, x - 1, 11 - tall + 2, 4, tall)
      box(brush, '#FFD36B', x, 11 - tall + 3, 2, tall)
    }
    outlined(brush, CREAM, 6, 6, 20, 12)
    box(brush, CORAL, 7, 10, 18, 3)
    roundThing(brush, CORAL, 12, 7, 5, 5)
    roundThing(brush, CORAL, 16, 7, 5, 5)
  })
}

/** Off the end of the jetty, for going round. */
export function paintCourseBuoy() {
  return picture(16, 24, (brush) => {
    oval(brush, 'rgba(32, 18, 58, 0.3)', 0, 18, 16, 6)
    roundThing(brush, CORAL, 2, 8, 13, 13)
    box(brush, CREAM, 3, 13, 11, 3)
    box(brush, PLUM, 8, 1, 1, 8)
    outlined(brush, YELLOW, 8, 0, 7, 5)
    box(brush, 'rgba(255, 255, 255, 0.7)', 1, 21, 14, 1)
  })
}
