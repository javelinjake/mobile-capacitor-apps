import type { Brush } from '../paint'
import type { Side } from './shapes'
import { box, scatter } from '../paint'
import { within } from './shapes'

/**
 * The sea, two frames of it. Everything here takes `frame`, 0 or 1: paint both and take turns, 0.9 seconds each. Pieces side
 * by side meet, so a bay can be made of several.
 */

export type Water = 'sea' | 'harbour'

const WATERS = {
  // The open sea, bright by day.
  sea: { deep: '#3FA3C4', dark: '#3796B8', streak: '#5FBBD6', shine: '#D8F3F8' },
  // Deeper, and black by night.
  harbour: { deep: '#2F749C', dark: '#28658B', streak: '#408EB4', shine: '#9CCBE2' },
}

/** Fills a box with water. Lay it under quays, piers and beaches first. */
export function water(brush: Brush, x: number, y: number, width: number, height: number, frame = 0, kind: Water = 'sea') {
  const { deep, dark, streak, shine } = WATERS[kind]
  within(brush, x, y, width, height, () => {
    box(brush, deep, x, y, width, height)
    // Streaks lie flat, and slide a little between the frames, some one way and some the other.
    for (let row = Math.floor(y / 4) - 1; row * 4 < y + height; row++) {
      for (let cell = Math.floor(x / 34) - 1; cell * 34 < x + width; cell++) {
        const roll = scatter(cell, row, 151)
        if (roll > 0.72)
          continue
        const slide = frame * (row % 2 === 0 ? 3 : -2)
        const left = cell * 34 + Math.floor(scatter(cell, row, 152) * 26) + slide
        const top = row * 4 + Math.floor(scatter(cell, row, 153) * 4)
        const long = 5 + Math.floor(scatter(cell, row, 154) * 9)
        box(brush, roll < 0.1 ? shine : roll < 0.45 ? streak : dark, left, top, long, 1)
        if (roll > 0.3 && roll < 0.38)
          box(brush, streak, left + 3, top + 1, long - 2, 1)
      }
    }
  })
}

const lap = (along: number, frame: number) => Math.round(1.8 + 1.4 * Math.sin((along + frame * 10) / 22) + 0.9 * Math.sin((along - frame * 6) / 9))

/**
 * The sea coming up a beach, about 8 pixels across. `sand` is where the beach is; the line from x, y runs `long` pixels along
 * (or down). Paint the sand up to the line, the water from it, and this last.
 */
export function surf(brush: Brush, x: number, y: number, long: number, sand: Side, frame = 0) {
  const isAcross = sand === 'above' || sand === 'below'
  // Out from the sand: wet sand, foam, then the pale water behind it.
  const put = (colour: string, along: number, out: number, deep: number, wide = 4) => {
    if (sand === 'above')
      box(brush, colour, along, y + out, wide, deep)
    else if (sand === 'below')
      box(brush, colour, along, y - out - deep, wide, deep)
    else if (sand === 'left')
      box(brush, colour, x + out, along, deep, wide)
    else
      box(brush, colour, x - out - deep, along, deep, wide)
  }
  const start = isAcross ? x : y
  within(brush, isAcross ? x : x - 12, isAcross ? y - 12 : y, isAcross ? long : 24, isAcross ? 24 : long, () => {
    for (let along = Math.floor(start / 4) * 4; along < start + long; along += 4) {
      const reach = lap(along, frame)
      put('#E2C684', along, -3, 3 + reach)
      put('#FFFFFF', along, reach, 2)
      put('#A9E0EC', along, reach + 2, 1)
      if (scatter(along / 4, frame, 157) < 0.4)
        put('#D8F3F8', along, reach + 5, 1, 4)
    }
  })
}

/** Water against a quay wall, a pile or a rock: the shade at the foot of it, and bits of foam. 4 tall, from the foot of the wall. */
export function lapping(brush: Brush, x: number, y: number, width: number, frame = 0, kind: Water = 'harbour') {
  const { dark, shine } = WATERS[kind]
  box(brush, 'rgba(32, 18, 58, 0.34)', x, y, width, 2)
  box(brush, dark, x, y + 2, width, 1)
  within(brush, x, y, width, 4, () => {
    for (let cell = Math.floor(x / 11) - 1; cell * 11 < x + width; cell++) {
      const roll = scatter(cell, 3, 161)
      if (roll < 0.75)
        box(brush, shine, cell * 11 + Math.floor(roll * 8) + frame * 2, y + (roll < 0.35 ? 1 : 2) - (frame && roll < 0.2 ? 1 : 0), 4 + Math.floor(roll * 5), 1)
    }
  })
}

/** The ring round something standing in the water. x is its middle, y where the water meets it. Under it, not over it. */
export function ripples(brush: Brush, x: number, y: number, width: number, frame = 0) {
  const wide = width + 4 + frame * 4
  box(brush, '#D8F3F8', x - Math.floor(wide / 2), y, wide, 1)
  box(brush, '#8CC6E2', x - Math.floor(wide / 2) + 3, y + 2, wide - 6, 1)
  box(brush, '#8CC6E2', x - Math.floor(wide / 2) - 3, y - 1, 3, 1)
  box(brush, '#8CC6E2', x + Math.ceil(wide / 2), y - 1, 3, 1)
}

/** A lantern or a lit window lying on the water, broken up by it: 22 across at the top, narrower as it comes towards you. For `paintLit`. x is its middle. */
export function reflection(brush: Brush, x: number, y: number, long = 26, frame = 0, colour = '#FFD98A') {
  for (let row = 0; row < long; row += 2) {
    const wide = Math.max(3, Math.round(22 * (1 - row / long * 0.75) * (0.55 + scatter(row, frame, 163) * 0.5)))
    const lean = Math.round((scatter(row, frame, 164) - 0.5) * 6)
    box(brush, row < long / 3 ? '#FFF3C4' : colour, x - Math.floor(wide / 2) + lean, y + row, wide, 1)
  }
}
