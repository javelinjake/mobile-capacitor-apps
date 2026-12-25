import type { Brush } from '../../paint'
import { box, outlined, PLUM } from '../../paint'

/** Far-off houses, lamps and boats, small enough to be a handful of pixels. */

export interface Front {
  x: number
  feet: number
  width: number
  /** From the ground to the gutter. */
  tall: number
  wall: string
  roof: readonly [string, string]
}

/** The front of a building: a wall, and a tiled roof wider towards the gutter. */
export function front(brush: Brush, { x, feet, width, tall, wall, roof: [tiles, dark] }: Front, pitch = 13) {
  const top = feet - tall
  outlined(brush, wall, x, top - 1, width, tall + 1)
  for (let row = 0; row < pitch; row++) {
    const out = Math.floor(row / 2.6) - 2
    box(brush, PLUM, x - out, top - pitch + row, width + out * 2, 1)
    if (row > 0 && row < pitch - 1)
      box(brush, row % 4 === 3 ? dark : tiles, x - out + 1, top - pitch + row, width + out * 2 - 2, 1)
  }
  box(brush, dark, x - 1, top - 1, width + 2, 1)
}

/** Glass, in a pale frame. */
export function pane(brush: Brush, x: number, y: number, width: number, height: number) {
  box(brush, '#F1E6D2', x - 1, y - 1, width + 2, height + 2)
  box(brush, '#48507E', x, y, width, height)
}

/** The same glass with somebody in. */
export function panes(brush: Brush, windows: readonly (readonly [number, number, number, number])[], colour = '#FFD98A') {
  for (const [x, y, width, height] of windows) {
    halo(brush, x + width / 2, y + height / 2, width * 1.7, 0.1)
    box(brush, colour, x, y, width, height)
    box(brush, '#FFF3C4', x, y, width, Math.ceil(height / 3))
  }
}

/** Light in flat rings, as it falls everywhere in the village. */
export function halo(brush: Brush, x: number, y: number, size: number, strength = 0.14, colour = '255, 206, 120') {
  for (const part of [1, 0.66, 0.38]) {
    const across = size * part
    for (let down = -Math.round(across); down < across; down++) {
      const half = Math.round(Math.sqrt(Math.max(0, across * across - (down + 0.5) ** 2)))
      box(brush, `rgba(${colour}, ${strength})`, Math.round(x) - half, Math.round(y) + down, half * 2, 1)
    }
  }
}

/** A lamp post, unlit: feet at `y`. */
export function post(brush: Brush, x: number, y: number, tall = 20) {
  box(brush, PLUM, x - 1, y - tall, 3, tall)
  box(brush, PLUM, x - 2, y - 2, 5, 2)
  box(brush, PLUM, x - 3, y - tall - 6, 7, 7)
}

export function postLit(brush: Brush, x: number, y: number, tall = 20) {
  halo(brush, x, y - tall - 3, 21)
  box(brush, '#FFD98A', x - 2, y - tall - 5, 5, 5)
  box(brush, '#FFF6D2', x - 1, y - tall - 5, 2, 3)
}

/** A string of lanterns between two points, one every nine pixels. Unlit it is only the wire. */
export function string(brush: Brush, [fromX, fromY]: readonly [number, number], [toX, toY]: readonly [number, number], sag: number, isLit: boolean) {
  const colours = ['#FFD98A', '#F08A74', '#8FE0D2', '#FFF3C4']
  for (let x = fromX; x <= toX; x++) {
    const along = (x - fromX) / (toX - fromX)
    const y = Math.round(fromY + (toY - fromY) * along + Math.sin(along * Math.PI) * sag)
    if (!isLit)
      box(brush, PLUM, x, y, 1, 1)
    else if ((x - fromX) % 9 === 4)
      lantern(brush, x, y + 1, colours[Math.floor((x - fromX) / 9) % colours.length]!)
  }
}

function lantern(brush: Brush, x: number, y: number, colour: string) {
  halo(brush, x + 1, y + 1, 7, 0.1)
  box(brush, colour, x, y, 2, 3)
}

/** Somewhere between a dinghy and a trawler, side on, its bow to the right. `x` is its middle and `water` where it floats. */
export function boat(brush: Brush, x: number, water: number, [hull, dark]: readonly [string, string], isLit = false) {
  for (let row = 0; row < 10; row++) {
    const half = 21 - Math.floor(row * row / 14)
    box(brush, PLUM, x - half - 1, water - 9 + row, half * 2 + 3, 1)
    if (row < 9)
      box(brush, row < 5 ? hull : dark, x - half, water - 9 + row, half * 2 + 1, 1)
  }
  box(brush, '#F1E6D2', x - 21, water - 9, 43, 1)
  outlined(brush, '#E8DCC8', x - 11, water - 20, 14, 12)
  box(brush, isLit ? '#FFE9A8' : '#48507E', x - 8, water - 17, 8, 5)
  box(brush, PLUM, x + 7, water - 32, 2, 24)
  box(brush, PLUM, x - 1, water - 28, 10, 1)
}
