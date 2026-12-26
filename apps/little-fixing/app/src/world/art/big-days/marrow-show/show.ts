import type { Save, Who } from '@ld/little-fixing-core'
import type { Vegetable } from '../../kit/vegetables'
import type { Brush } from '../../paint'
import { dressOf } from '../../../dress'
import { paintPartyFlags } from '../../kit/big-days'
import { wearing } from '../../kit/months'
import { oval, roundThing } from '../../kit/shapes'
import { paintBeanPole, vegetables } from '../../kit/vegetables'
import { box, picture, PLUM, scatter } from '../../paint'
import { paintPerson } from '../../people'

/** What is behind the table, close to or not: a hedge, some grass, a string of flags, and people who are looking at anything else. */

/** From this tall there is room for some of the allotments behind everybody. */
const TALL = 150

export function paintAllotment(width: number, height: number, save: Save) {
  return wearing(dressOf('allotments', save), () => picture(width, height, (brush) => {
    const hedge = Math.max(17, Math.round(height * 0.17))
    box(brush, '#A9DCF3', 0, 0, width, hedge)
    // Clipped, by somebody who had other things on.
    for (let x = -6; x < width; x += 11) {
      const tall = 7 + Math.floor(scatter(x, 1, 261) * 4)
      roundThing(brush, '#2F8A57', x, hedge - tall, 17, tall + 9)
      oval(brush, '#48B06E', x + 2, hedge - tall + 1, 12, tall)
      oval(brush, '#7FD48E', x + 3, hedge - tall + 2, 5, 2)
    }
    box(brush, '#6CC06A', 0, hedge, width, height - hedge)
    box(brush, 'rgba(32, 18, 58, 0.2)', 0, hedge, width, 3)
    for (let blade = 0; blade < width * height / 90; blade++)
      box(brush, scatter(blade, 3, 262) < 0.5 ? '#5BB05E' : '#86D07C', Math.floor(scatter(blade, 1, 262) * width), hedge + 5 + Math.floor(scatter(blade, 2, 262) * (height - hedge)), 2, 1)
    if (height >= TALL) {
      bed(brush, 10, hedge + 15, Math.round(width * 0.34), ['lettuce', 'leek'])
      bed(brush, Math.round(width * 0.56), hedge + 15, Math.round(width * 0.36), ['cabbage', 'onion'])
      for (let pole = 0; pole < 3; pole++)
        brush.drawImage(paintBeanPole(pole), Math.round(width * 0.44) + pole * 6 - 9, hedge - 8 + pole)
    }
    else {
      bed(brush, Math.round(width * 0.5), hedge + 6, Math.round(width * 0.4), ['cabbage'])
    }
    brush.drawImage(paintPartyFlags(width + 12, 6), -6, 1)
  }))
}

function bed(brush: Brush, x: number, y: number, wide: number, rows: readonly Vegetable[]) {
  const deep = rows.length * 15 + 5
  box(brush, '#A2683A', x - 1, y - 1, wide + 2, deep + 3)
  box(brush, '#7A4A2B', x, y, wide, deep)
  box(brush, '#5E3720', x, y, wide, 2)
  rows.forEach((kind, row) => vegetables(brush, x + 4, y + 4 + row * 15, wide - 6, kind))
}

/** Somebody behind the table. `isUp` is a hop, and `isLooking` is at you, and not at the sky. */
export function standBehind(brush: Brush, who: Who, x: number, feet: number, { isLooking = false, up = 0, away = 'left' }: { isLooking?: boolean, up?: number, away?: 'left' | 'right' } = {}) {
  if (up === 0)
    oval(brush, 'rgba(32, 18, 58, 0.25)', Math.round(x) - 6, Math.round(feet) - 3, 12, 4)
  brush.drawImage(paintPerson(who)[isLooking ? 'down' : away].stand, Math.round(x) - 7, Math.round(feet) - 26 - up)
}

/** An ironed cloth, from its back edge down to the bottom of the picture. */
export function drawCloth(brush: Brush, top: number, width: number, height: number) {
  box(brush, PLUM, 0, top - 1, width, 1)
  box(brush, '#FFFFFF', 0, top, width, height - top)
  box(brush, '#EFE9F4', 0, top + 9, width, height - top)
  box(brush, '#D9CFE4', 0, top + 9, width, 1)
  for (let fold = 7; fold < width; fold += 21)
    box(brush, '#DED5E8', fold, top + 11, 2, height - top)
}
