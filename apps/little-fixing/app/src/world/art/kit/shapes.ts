import type { Brush } from '../paint'
import { box, PLUM, scatter } from '../paint'

/** Shapes the rest of the kit is made of. Patterns are laid by where they are in the place, so two pieces side by side always meet. */

/** Which side of a thing. The sea is `below` a quay, the grass is `left` of a path. */
export type Side = 'above' | 'below' | 'left' | 'right'

/** Whatever `paint` does is cut off clean at the edge of this box. */
export function within(brush: Brush, x: number, y: number, width: number, height: number, paint: () => void) {
  brush.save()
  brush.beginPath()
  brush.rect(x, y, width, height)
  brush.clip()
  paint()
  brush.restore()
}

/** One of a list, the same one every time for the same place. Say a thing twice to see it twice as often. */
export function pick<Thing>(things: readonly Thing[], x: number, y: number, salt = 0): Thing {
  return things[Math.floor(scatter(x, y, salt) * things.length)]!
}

/** Drops things about, one to each square of `every` pixels at most. `roll` is a number from 0 up to 1 to choose with. */
export function sprinkle(x: number, y: number, width: number, height: number, { every, chance = 1, salt }: { every: number, chance?: number, salt: number }, put: (x: number, y: number, roll: number) => void) {
  for (let row = Math.floor(y / every) - 1; row * every < y + height; row++) {
    for (let column = Math.floor(x / every) - 1; column * every < x + width; column++) {
      if (scatter(column, row, salt) < chance)
        put(column * every + Math.floor(scatter(column, row, salt + 1) * every), row * every + Math.floor(scatter(column, row, salt + 2) * every), scatter(column, row, salt + 3))
    }
  }
}

export interface Stone {
  width: number
  height: number
  /** How far every other row is moved along. Half a stone, unless said. */
  shift?: number
}

export interface StoneTones {
  gap: string
  faces: readonly string[]
  /** One pixel of light along the top of each stone. */
  light?: string
}

/** Rows of stones or slabs. Each stone keeps its own tone wherever the piece starts. */
export function stones(brush: Brush, x: number, y: number, width: number, height: number, stone: Stone, { gap, faces, light }: StoneTones, salt = 0) {
  const shift = stone.shift ?? Math.floor(stone.width / 2)
  within(brush, x, y, width, height, () => {
    box(brush, gap, x, y, width, height)
    for (let row = Math.floor(y / stone.height); row * stone.height < y + height; row++) {
      const start = row % 2 === 0 ? 0 : shift
      for (let column = Math.floor((x - start) / stone.width); column * stone.width + start < x + width; column++) {
        const left = column * stone.width + start
        const top = row * stone.height
        box(brush, pick(faces, column, row, salt), left, top, stone.width - 1, stone.height - 1)
        if (light)
          box(brush, light, left, top, stone.width - 1, 1)
      }
    }
  })
}

/** Rows of boards of all lengths, end to end. `nail` is a dot at each end of a board. */
export function boards(brush: Brush, x: number, y: number, width: number, height: number, { tall, about, gap, faces, nail }: { tall: number, about: number, gap: string, faces: readonly string[], nail?: string }, salt = 0) {
  within(brush, x, y, width, height, () => {
    for (let row = Math.floor(y / tall); row * tall < y + height; row++) {
      const top = row * tall
      box(brush, faces[Math.abs(row) % faces.length]!, x, top, width, tall - 1)
      box(brush, gap, x, top + tall - 1, width, 1)
      for (let cell = Math.floor(x / about) - 1; cell * about < x + width; cell++) {
        const end = cell * about + Math.floor(scatter(cell, row, salt) * about * 0.8)
        box(brush, gap, end, top, 1, tall - 1)
        if (nail) {
          box(brush, nail, end - 2, top + Math.floor(tall / 2) - 1, 1, 1)
          box(brush, nail, end + 2, top + Math.floor(tall / 2) - 1, 1, 1)
        }
      }
    }
  })
}

/** A filled oval made of whole pixels. x and y are its top left. */
export function oval(brush: Brush, colour: string, x: number, y: number, width: number, height: number) {
  for (let row = 0; row < height; row++) {
    const lean = (row + 0.5 - height / 2) / (height / 2)
    const inset = Math.round(width / 2 * (1 - Math.sqrt(1 - lean * lean)))
    box(brush, colour, x + inset, y + row, width - inset * 2, 1)
  }
}

/** An oval with the plum line round it, inside the size you give. */
export function roundThing(brush: Brush, colour: string, x: number, y: number, width: number, height: number) {
  oval(brush, PLUM, x, y, width, height)
  oval(brush, colour, x + 1, y + 1, width - 2, height - 2)
}

/** A line of square dots from one point to another, both ends drawn. */
export function line(brush: Brush, colour: string, fromX: number, fromY: number, toX: number, toY: number, thick = 1) {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1)
  for (let step = 0; step <= steps; step++)
    box(brush, colour, Math.round(fromX + (toX - fromX) * step / steps), Math.round(fromY + (toY - fromY) * step / steps), thick, thick)
}

/** How far down something hung between two points is, a part of the way along from 0 to 1. */
export const hangs = (along: number, sag: number) => Math.round(sag * 4 * along * (1 - along))
