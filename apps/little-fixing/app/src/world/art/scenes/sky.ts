import type { Brush } from '../paint'
import { box, scatter } from '../paint'

/** The sky, the sun and the sea, for the two painted pages. Everything is in art pixels, for a picture of any size. */

/** Flat bands of colour from the top down to `horizon`. */
export function sky(brush: Brush, colours: readonly string[], width: number, horizon: number) {
  const deep = horizon / colours.length
  colours.forEach((colour, band) => {
    const top = Math.round(band * deep)
    box(brush, colour, 0, top, width, Math.round((band + 1) * deep) - top)
  })
}

/** Two flat slabs, the smaller on top. */
export function cloud(brush: Brush, x: number, y: number, long: number, colour = 'rgba(255, 248, 234, 0.36)') {
  box(brush, colour, x + Math.round(long * 0.16), y - 3, Math.round(long * 0.58), 3)
  box(brush, colour, x, y, long, 4)
}

/** Half a sun, on its way down. x is its middle. */
export function sun(brush: Brush, x: number, horizon: number, size: number, colour: string) {
  for (let up = 0; up < size; up++) {
    const half = Math.round(Math.sqrt(size * size - (up + 0.5) ** 2) * 0.76)
    box(brush, colour, x - half, horizon - up - 1, half * 2, 1)
  }
}

/** Where the sun lies on the water: tidy near the horizon, and broken up as it comes towards you. */
export function sunOnWater(brush: Brush, x: number, horizon: number, deep: number, colour: string) {
  for (let row = 0; row * 2 + 1 < deep; row++) {
    const isTidy = row < 5
    const wide = isTidy ? 18 + row * 3 : 6 + Math.round(scatter(row, 1, 301) * 10)
    const lean = isTidy ? 0 : Math.round((scatter(row, 2, 301) - 0.5) * 22)
    box(brush, colour, x - Math.floor(wide / 2) + lean, horizon + row * 2 + 1, wide, 1)
  }
}

/** Water from the horizon down, with short flat streaks on it. */
export function sea(brush: Brush, width: number, horizon: number, deep: number, { water, streak, shine }: { water: string, streak: string, shine: string }) {
  box(brush, water, 0, horizon, width, deep)
  for (let row = 0; row * 4 < deep - 4; row++) {
    for (let cell = 0; cell * 30 < width; cell++) {
      const roll = scatter(cell, row, 311)
      if (roll > 0.45)
        continue
      const left = cell * 30 + Math.floor(scatter(cell, row, 312) * 22)
      box(brush, roll < 0.12 ? shine : streak, left, horizon + 5 + row * 4 + Math.floor(scatter(cell, row, 313) * 3), 4 + Math.floor(scatter(cell, row, 314) * 10), 1)
    }
  }
}

/** Blue down to peach over the pier, before the dusk goes over it. */
export const PIER_SKY = ['#5A6FCA', '#7779D2', '#A18BD1', '#CEA0C0', '#ECBDA2', '#F9E1A2']
