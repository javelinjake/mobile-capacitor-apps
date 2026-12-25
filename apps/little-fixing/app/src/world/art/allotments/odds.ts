import type { Brush } from '../paint'
import { write } from '../kit/letters'
import { line } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** Small things people have put down and mean to come back to. */

const COURGETTES = { face: '#4F9A44', light: '#A5CC6A', dark: '#2F6B35' }

/** A crate with far too many courgettes in it, and a sign. 28 by 32. */
export function paintFreeBox() {
  return picture(28, 32, (brush) => {
    shade(brush, 1, 28, 27, 4, 0.3)
    outlined(brush, '#8A6B4A', 12, 8, 4, 12)
    outlined(brush, '#FFF3DC', 3, 0, 22, 11)
    box(brush, '#D8C9AC', 4, 9, 20, 1)
    write(brush, 'Free', 6, 3, '#8E3B34')
    for (const [x, y, wide] of [[3, 14, 13], [13, 13, 12], [6, 16, 15]] as const) {
      outlined(brush, COURGETTES.face, x, y, wide, 5)
      box(brush, COURGETTES.light, x + 2, y + 1, wide - 5, 1)
      box(brush, COURGETTES.dark, x + 1, y + 3, wide - 2, 1)
      box(brush, '#F2D279', x + wide - 2, y + 1, 1, 2)
    }
    outlined(brush, '#C99A5B', 1, 19, 26, 12)
    box(brush, '#7A5531', 2, 24, 24, 1)
    box(brush, '#E2B07A', 2, 25, 24, 1)
    box(brush, '#E2B07A', 2, 20, 24, 1)
    for (const post of [2, 23])
      box(brush, '#A2784A', post, 20, 3, 10)
    // One has got out.
    box(brush, PLUM, 20, 28, 8, 4)
    box(brush, COURGETTES.face, 21, 29, 6, 2)
    box(brush, COURGETTES.light, 22, 29, 3, 1)
  })
}

/** The post at a way out, with a lantern on it: 10 by 40. */
export function paintGateLamp() {
  return picture(10, 40, (brush) => {
    outlined(brush, '#8A6B4A', 2, 13, 6, 27)
    box(brush, '#A98A66', 3, 14, 1, 25)
    outlined(brush, '#33456E', 3, 0, 4, 3)
    outlined(brush, '#33456E', 0, 2, 10, 3)
    outlined(brush, '#DCE8EE', 1, 4, 8, 8)
    box(brush, '#FFFFFF', 2, 5, 2, 4)
    outlined(brush, '#33456E', 0, 11, 10, 3)
  })
}

/** It alight: the same place, for a sprite that shines. */
export function paintGateLampLit() {
  return picture(10, 40, (brush) => {
    box(brush, '#FFE9A8', 2, 5, 6, 6)
    box(brush, '#FFFFFF', 3, 6, 2, 3)
  })
}

/** What was picked this morning, 18 by 13, straight on to the ground. */
export function tomatoCrate(brush: Brush, x: number, y: number) {
  for (const [across, down] of [[2, 1], [6, 0], [10, 1], [13, 0]] as const) {
    outlined(brush, CORAL, x + across, y + down, 5, 5)
    box(brush, '#FF9A86', x + across + 1, y + down + 1, 1, 1)
    box(brush, '#48B06E', x + across + 2, y + down, 1, 1)
  }
  outlined(brush, '#C99A5B', x, y + 4, 20, 9)
  box(brush, '#E2B07A', x + 1, y + 5, 18, 1)
  box(brush, '#7A5531', x + 1, y + 8, 18, 1)
}

/** A watering can, 19 by 13, its spout to the left. */
export function wateringCan(brush: Brush, x: number, y: number) {
  line(brush, PLUM, x + 8, y + 9, x + 1, y + 2, 4)
  line(brush, '#4BA0AE', x + 8, y + 10, x + 2, y + 3, 2)
  outlined(brush, '#63B4BC', x, y, 6, 4)
  outlined(brush, PLUM, x + 13, y + 3, 6, 8)
  box(brush, CREAM, x + 16, y + 5, 1, 4)
  outlined(brush, '#4BA0AE', x + 7, y + 4, 9, 9)
  box(brush, '#63B4BC', x + 8, y + 5, 2, 7)
  box(brush, PLUM, x + 9, y + 1, 5, 1)
  box(brush, PLUM, x + 8, y + 2, 1, 2)
  box(brush, PLUM, x + 14, y + 2, 1, 2)
}

/** A bulb on a wire, for whoever is still at the workbench after dark. 9 by 9, its top on a beam. */
export function bulb(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x + 4, y, 1, 3)
  outlined(brush, '#2B8C7E', x, y + 2, 9, 4)
  outlined(brush, '#DCE8EE', x + 2, y + 5, 5, 4)
}

export function bulbLit(brush: Brush, x: number, y: number) {
  box(brush, '#FFE9A8', x + 2, y + 5, 5, 4)
  box(brush, '#FFFFFF', x + 3, y + 6, 2, 2)
}

/** A cabbage white, who has heard about the cabbages. 6 by 6, wings open or shut. */
export function paintButterfly(frame: number) {
  return picture(7, 6, (brush) => {
    box(brush, PLUM, 3, 1, 1, 4)
    if (frame === 0) {
      box(brush, CREAM, 0, 0, 3, 3)
      box(brush, CREAM, 4, 0, 3, 3)
      box(brush, '#E3D6B4', 1, 3, 2, 2)
      box(brush, '#E3D6B4', 4, 3, 2, 2)
      box(brush, '#8E8598', 0, 0, 1, 1)
      box(brush, '#8E8598', 6, 0, 1, 1)
      return
    }
    box(brush, CREAM, 2, 0, 1, 4)
    box(brush, CREAM, 4, 0, 1, 4)
  })
}

/** Where Pat came over the grass, stood about looking at somebody's rows, and went home again. 40 by 30. */
export function paintFootprints() {
  return picture(40, 30, (brush) => {
    // Over, two rows of steps one in front of the other, and then side by side for quite some time.
    for (const [x, y] of [[36, 1], [30, 5], [25, 4], [19, 9], [14, 8], [3, 12], [3, 17], [16, 20], [22, 23], [27, 22], [34, 26]] as const) {
      shade(brush, x, y, 3, 2, 0.32)
      shade(brush, x - 2, y, 1, 2, 0.32)
    }
  })
}
