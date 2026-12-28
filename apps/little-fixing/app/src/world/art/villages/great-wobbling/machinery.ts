import type { Brush } from '../../paint'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { gear } from '../nether-creak/ferry'
import { CAR, DECKS } from './layout'
import { tipped } from './tipping'

/** What holds the village up, and what goes up out of it. */

const { width: WIDE, height: TALL } = CAR
const RED = { light: '#F78E7C', main: CORAL, shade: '#B23F3A', dark: '#7E2B30' }

/** How far a look of the car is tipped, from -3 to 3, in pixels at the end of the floor. */
export const TIPS = 2

/** The back of the cable car, with everybody still to go in it: 46 by 52. */
export function paintCarBack(tip: string) {
  return tipped(picture(WIDE, TALL, (brush) => {
    outlined(brush, '#5B3426', 3, 14, WIDE - 6, TALL - 18)
    box(brush, '#7A4A33', 4, 15, WIDE - 8, 26)
    // The windows at the back of it: a good deal of sky.
    for (const pane of [6, 25]) {
      outlined(brush, '#A9D6E8', pane, 17, 15, 13)
      box(brush, '#D3EEF6', pane + 1, 18, 6, 5)
    }
    outlined(brush, '#C99A5B', 5, 34, WIDE - 10, 7)
    box(brush, '#A9805C', 4, 41, WIDE - 8, 6)
  }), Number(tip) * TIPS)
}

/** And the front, to go over them. `tip/strap` or `tip/tie`: what there is to hold on to. */
export function paintCarFront(look: string) {
  const [tip, holds] = look.split('/')
  return tipped(picture(WIDE, TALL, (brush) => {
    // What it hangs by.
    outlined(brush, '#5A5280', WIDE / 2 - 3, 0, 6, 10)
    roundThing(brush, '#98A1B3', WIDE / 2 - 5, 0, 10, 7)
    // The roof.
    outlined(brush, RED.shade, 1, 8, WIDE - 2, 8)
    box(brush, RED.main, 3, 9, WIDE - 6, 4)
    box(brush, RED.light, 5, 9, WIDE - 12, 1)
    for (const post of [1, WIDE - 6]) {
      outlined(brush, RED.main, post, 14, 5, 24)
      box(brush, RED.light, post + 1, 15, 1, 21)
    }
    // Something to hold, to one side of whoever is holding it, or it would hang in front of their face.
    const hangs = WIDE / 2 + 9
    if (holds === 'strap') {
      outlined(brush, YELLOW, hangs - 2, 15, 4, 6)
      outlined(brush, YELLOW, hangs - 4, 20, 8, 7)
      box(brush, '#5B3426', hangs - 2, 22, 4, 3)
    }
    else {
      line(brush, PLUM, hangs, 15, hangs + 1, 20)
    }
    outlined(brush, RED.main, 0, 35, WIDE, 15)
    box(brush, RED.light, 1, 36, WIDE - 2, 2)
    box(brush, CREAM, 1, 42, WIDE - 2, 2)
    box(brush, RED.shade, 1, 46, WIDE - 2, 3)
    outlined(brush, CREAM, WIDE / 2 - 5, 38, 10, 9)
    box(brush, RED.shade, WIDE / 2 - 1, 40, 2, 5)
    outlined(brush, '#33456E', 4, 49, WIDE - 8, 3)
  }), Number(tip) * TIPS)
}

/** A cup of cocoa on the rail, 13 by 16: `full`, `half` or `drops`, and one of two wisps of steam. What has gone has gone down the outside. */
export function paintCocoa(look: string) {
  const [left, wisp] = look.split('/')
  return picture(13, 16, (brush) => {
    outlined(brush, CREAM, 8, 9, 5, 5)
    outlined(brush, '#4F8FCB', 1, 7, 9, 9)
    box(brush, '#7DB2E0', 2, 9, 1, 5)
    if (left === 'drops') {
      box(brush, PLUM, 2, 8, 7, 1)
      for (const [x, y, tall] of [[3, 9, 5], [6, 9, 6], [8, 9, 3]] as const)
        box(brush, '#7A4A33', x, y, 1, tall)
      return
    }
    box(brush, '#7A4A33', 2, 8, 7, left === 'full' ? 2 : 1)
    box(brush, left === 'full' ? '#FFFFFF' : '#7A4A33', left === 'full' ? 4 : 7, left === 'full' ? 7 : 9, left === 'full' ? 3 : 1, left === 'full' ? 2 : 5)
    for (const [index, y] of [1, 3, 5].entries())
      box(brush, 'rgba(255, 255, 255, 0.75)', 4 + ((index + Number(wisp)) % 2), y, left === 'full' ? 2 : 1, 1)
  })
}

/** The big wheel by the dock that winds it, 50 by 42. Broken, it has tape on, and a mug to catch the bits. Mended, it is one of four turns. */
export function paintWinch(look: string) {
  const [state, turn] = look.split('/')
  const turned = Number(turn) * Math.PI / 24
  return picture(52, 46, (brush) => {
    shade(brush, 1, 42, 46, 4)
    outlined(brush, '#5A5280', 2, 33, 44, 11)
    box(brush, '#7D74A8', 3, 34, 42, 1)
    for (const leg of [6, 36])
      outlined(brush, '#3A3458', leg, 18, 6, 17)
    // The drum, and the cable off it.
    outlined(brush, '#C1902E', 24, 16, 18, 18)
    for (let coil = 18; coil < 33; coil += 3)
      box(brush, '#C9CED8', 25, coil, 16, 2)
    line(brush, '#4A4358', 40, 16, 51, 2)
    if (state === 'broken') {
      gear(brush, 15, 20, 12, 12, 0.2, '#98A1B3')
      // Four teeth are not there. There is tape, to show willing.
      for (const [x, y] of [[21, 9], [25, 14], [27, 20]] as const)
        oval(brush, '#5A5280', x, y, 5, 5)
      line(brush, CREAM, 5, 14, 24, 25, 3)
      line(brush, '#D8C9AC', 7, 27, 22, 12, 3)
      outlined(brush, '#4B6BE0', 28, 36, 7, 7)
      return
    }
    gear(brush, 15, 20, 12, 12, turned, '#F0EAFA')
    gear(brush, 31, 9, 5, 6, -turned * 2, YELLOW)
  })
}

/** What your workbench goes about on, 46 by 13: four wheels, and a brake that is on or off. */
export function paintTrolley(hasBrakeOn: boolean) {
  return picture(48, 14, (brush) => {
    outlined(brush, '#4F6FD0', 0, 2, 46, 5)
    box(brush, '#7F97F2', 1, 3, 44, 1)
    for (const wheel of [4, 33])
      roundThing(brush, '#C9CED8', wheel, 4, 9, 9)
    for (const wheel of [8, 37])
      box(brush, PLUM, wheel, 8, 1, 1)
    line(brush, CORAL, 22, 6, hasBrakeOn ? 17 : 26, hasBrakeOn ? 12 : 1, 3)
  })
}

/** By the dock, on a hook of its own, 18 by 40: a tie with ducks on, or the strap that goes in the car. */
export function paintStrapHook(isMended: boolean) {
  return picture(20, 42, (brush) => {
    shade(brush, 4, 39, 12, 3)
    outlined(brush, '#7A4A33', 7, 0, 5, 41)
    box(brush, '#A2683A', 8, 1, 1, 38)
    outlined(brush, '#E9B479', 1, 2, 17, 8)
    box(brush, '#5B3426', 4, 5, 11, 1)
    if (isMended) {
      outlined(brush, YELLOW, 5, 11, 5, 7)
      outlined(brush, YELLOW, 2, 16, 11, 11)
      outlined(brush, '#7A4A33', 5, 19, 5, 5)
      box(brush, '#FFE08A', 3, 17, 9, 1)
      return
    }
    outlined(brush, '#4B6BE0', 5, 11, 6, 5)
    line(brush, PLUM, 7, 15, 5, 26, 6)
    line(brush, '#4B6BE0', 8, 15, 6, 26, 4)
    for (const [x, y] of [[8, 18], [7, 23]] as const)
      box(brush, YELLOW, x, y, 2, 2)
    outlined(brush, '#4B6BE0', 4, 27, 8, 5)
  })
}

export const STILTS = { x: DECKS[0].left - 14, top: 272, width: DECKS[2].right - DECKS[0].left + 28, height: 146 }

/** Under the front of it all, six at a time. They are wider apart further down, and nobody has been to look at the bottom. `look` is how far over they are. */
export function paintStilts(look: string) {
  const over = Number(look) * 5
  const { x: left, width, height } = STILTS
  const slope = (x: number, down: number) => Math.round(x + over * down / height)
  return picture(width, height, (brush) => {
    for (const { left: from, right: to } of DECKS) {
      const legs = [from + 8, (from + to) / 2 - 5, to - 18].map(x => x - left)
      for (const down of [34, 88]) {
        for (let x = legs[0]!; x < legs[2]!; x++) {
          box(brush, PLUM, slope(x, down), down - 1, 1, 7)
          box(brush, '#8A5A3C', slope(x, down), down, 1, 5)
          box(brush, '#A2683A', slope(x, down), down, 1, 1)
        }
      }
      for (const leg of legs) {
        for (let down = 0; down < height; down++) {
          const x = slope(leg, down)
          box(brush, PLUM, x, down, 10, 1)
          box(brush, down % 23 === 0 ? '#5B3426' : '#7A4A33', x + 1, down, 8, 1)
          box(brush, down % 23 === 0 ? '#5B3426' : '#A2683A', x + 1, down, 2, 1)
        }
      }
    }
  })
}

/** Round the tallest of them, 44 by 52: a clothes prop, a bandage and a bow. Or two braces that you could stand a village on. */
export function paintBraces(isMended: boolean) {
  return picture(46, 54, (brush) => {
    if (isMended) {
      for (const [fromX, toX] of [[4, 40], [40, 4]] as const) {
        line(brush, PLUM, fromX - 2, 5, toX - 2, 45, 7)
        line(brush, '#E8641C', fromX - 1, 6, toX - 1, 45, 5)
        line(brush, '#FFA765', fromX - 1, 6, toX - 1, 45, 1)
      }
      for (const [x, y] of [[0, 0], [36, 0], [0, 42], [36, 42], [18, 20]] as const) {
        roundThing(brush, '#E8641C', x, y, 10, 10)
        box(brush, '#C9CED8', x + 4, y + 4, 2, 2)
      }
      return
    }
    line(brush, PLUM, 5, 48, 32, 2, 4)
    line(brush, '#C99A5B', 6, 48, 33, 2, 2)
    outlined(brush, CREAM, 14, 14, 18, 16)
    for (const wrap of [18, 22, 26])
      box(brush, '#D8C9AC', 15, wrap, 16, 1)
    // A bow. Somebody took trouble over that.
    outlined(brush, CORAL, 11, 31, 10, 7)
    outlined(brush, CORAL, 25, 31, 10, 7)
    outlined(brush, '#F78E7C', 20, 32, 6, 5)
    line(brush, CORAL, 20, 37, 17, 45, 2)
    line(brush, CORAL, 25, 37, 28, 45, 2)
  })
}

/** The other end of it: a pole behind your garage with a wheel on, and the cable away over the hill. 112 by 112, with a basket on it when there is something in it. */
export function paintCablePost(hasBasket: boolean) {
  return picture(112, 112, (brush) => {
    line(brush, '#4A4358', 6, 33, 111, 0)
    shade(brush, 1, 109, 12, 3)
    outlined(brush, '#7A4A33', 4, 34, 5, 77)
    box(brush, '#A2683A', 5, 35, 1, 74)
    roundThing(brush, '#5A5280', 1, 27, 11, 11)
    box(brush, YELLOW, 5, 31, 3, 3)
    if (!hasBasket)
      return
    brush.save()
    brush.translate(10, 32)
    basket(brush)
    brush.restore()
  })
}

/** Wicker, with a lid and a bell, 18 by 22: what your spools come in. */
export function paintBasket() {
  return picture(20, 24, basket)
}
export function basket(brush: Brush) {
  line(brush, PLUM, 9, 0, 3, 9)
  line(brush, PLUM, 9, 0, 15, 9)
  outlined(brush, '#C99A5B', 0, 9, 19, 13)
  box(brush, '#E3B878', 1, 10, 17, 2)
  for (let weave = 0; weave < 6; weave++)
    box(brush, '#A2683A', 2 + weave * 3, 13 + weave % 2 * 4, 2, 2)
  outlined(brush, '#A2683A', 0, 7, 19, 4)
  outlined(brush, YELLOW, 7, 2, 5, 5)
}
