import type { OnATable } from '../../kit/big-days'
import type { Brush } from '../../paint'
import { paintPartyTable } from '../../kit/big-days'
import { paintBarrel } from '../../kit/harbour-things'
import { line, roundThing } from '../../kit/shapes'
import { box, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { paintPan, paintPancake } from './pancakes'

/** The Pancake Race as you come up to it: a barrel of pans, Bex’s griddle, chalk on the ground, and, afterwards, pancakes. */

const CHALK = 'rgba(255, 255, 255, 0.82)'

/** A barrel with the pans on it, one on top of another. 24 by 38. */
export function paintPans(count: number) {
  return picture(24, 38, (brush) => {
    brush.drawImage(paintBarrel(), 4, 18)
    for (let pan = 0; pan < count; pan++)
      brush.drawImage(paintPan(pan % 3 === 0 ? 'thick' : 'plain'), 1 + (pan % 2) * 2, 16 - pan * 3)
    if (count > 5)
      brush.drawImage(paintPancake('flat'), 9, 16 - count * 3)
  })
}

function griddle(heap: number): OnATable {
  return (brush, x, y) => {
    shade(brush, x, y + 1, 34, 2, 0.3)
    outlined(brush, '#4A4560', x, y - 4, 34, 6)
    box(brush, '#7C7694', x + 1, y - 3, 32, 1)
    for (const [across, wide] of [[3, 8], [13, 8], [23, 8]] as const) {
      box(brush, '#CF8B36', x + across, y - 5, wide, 2)
      box(brush, '#FFE3A0', x + across + 1, y - 5, wide - 3, 1)
    }
    // The ones that are done, with a tea towel that is not really covering them.
    for (let one = 0; one < heap; one++) {
      box(brush, PLUM, x + 37, y - 1 - one * 2, 12, 3)
      box(brush, one % 2 === 0 ? '#F2C15E' : '#CF8B36', x + 38, y - 1 - one * 2, 10, 1)
    }
    if (heap > 4) {
      outlined(brush, '#FFFFFF', x + 36, y - 3 - heap * 2, 14, 5)
      box(brush, '#8FB8E0', x + 37, y - 1 - heap * 2, 12, 1)
    }
  }
}

function jugAndLemons(lemons: number): OnATable {
  return (brush, x, y) => {
    outlined(brush, '#8FB8E0', x, y - 11, 9, 12)
    box(brush, '#CFE3F5', x + 1, y - 10, 2, 10)
    box(brush, '#FFF3CE', x + 1, y - 11, 7, 2)
    line(brush, PLUM, x + 9, y - 8, x + 9, y - 3)
    for (let lemon = 0; lemon < lemons; lemon++)
      roundThing(brush, YELLOW, x + 11 + lemon * 6, y - 4 - (lemon % 2), 7, 5)
  }
}

/** Three tiles of griddle, `heap` pancakes high. */
export const paintGriddle = (heap: number, lemons: number) => paintPartyTable(48 + 22, { up: 22, things: [[2, griddle(heap)], [53, jugAndLemons(lemons)]] })

/** A cross on the ground in a square, for where to flip. Flat, so everybody walks over it. 26 by 13. */
export function paintChalk() {
  return picture(26, 13, (brush) => {
    chalky(brush, 0, 0, 25, 0)
    chalky(brush, 0, 12, 25, 12)
    chalky(brush, 0, 0, 0, 12)
    chalky(brush, 25, 0, 25, 12)
    chalky(brush, 6, 3, 19, 9)
    chalky(brush, 6, 9, 19, 3)
  })
}

/** A line with bits missing, the way chalk is on a pavement. */
function chalky(brush: Brush, fromX: number, fromY: number, toX: number, toY: number) {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY))
  for (let step = 0; step <= steps; step++) {
    if ((step * 7 + fromX + fromY) % 11 !== 0)
      box(brush, CHALK, Math.round(fromX + (toX - fromX) * step / steps), Math.round(fromY + (toY - fromY) * step / steps), 1, 1)
  }
}

/** Black and white squares across the way, more or less. 10 by 34. */
export function paintFinishLine() {
  return picture(10, 34, (brush) => {
    for (let row = 0; row < 8; row++) {
      for (let column = 0; column < 2; column++)
        box(brush, (row + column) % 2 === 0 ? CHALK : 'rgba(42, 31, 61, 0.6)', 1 + column * 4, 1 + row * 4, 4, 4)
    }
  })
}

/** One that came down on something, and has been left there. */
export const paintLeftOne = () => paintPancake('on-top')
export const paintHungOne = () => paintPancake('hung')
