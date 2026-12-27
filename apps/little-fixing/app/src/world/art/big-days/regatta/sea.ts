import type { regattaGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { box, scatter } from '../../paint'

/** The three kinds of water there are on a Regatta day. It has to be plain which it is from across the quay, and it moves. */

type Water = regattaGame.Water

const TONES = { deep: '#3FA3C4', dark: '#3796B8', streak: '#5FBBD6', shine: '#D8F3F8', darkest: '#2F86A8' }

/** From one roller to the next, and how far they lean over. */
const [APART, SLANT] = [46, 0.45]
const ROLL = 15

/** How high a boat is off the flat at a spot, in pixels, and how far its nose is up. The same waves as are painted. */
export function lifted(water: Water, x: number, y: number, now: number): { up: number, nose: number, lean: number } {
  if (water === 'flat')
    return { up: 0, nose: 0, lean: Math.sin(now * 1.3 + y) * 1.2 }
  if (water === 'chop')
    return { up: Math.sin(now * 7 + x * 0.21 + y) * 1.5, nose: 0, lean: Math.sin(now * 5.3 + y * 2 + x * 0.1) * 3.2 }
  const phase = (x - y * SLANT - now * ROLL) / APART * Math.PI * 2
  return { up: Math.cos(phase) * 3, nose: Math.sin(phase) * 2.6, lean: 0 }
}

/** Fills a strip with sea. `from` is how far along the course its left edge is, so that the waves stay where they are as you go by. */
export function paintSea(brush: Brush, water: Water, from: number, top: number, width: number, height: number, now: number) {
  box(brush, TONES.deep, 0, top, width, height)
  const left = Math.floor(from)
  if (water === 'rollers')
    rollers(brush, left, top, width, height, now)
  if (water === 'flat')
    clouds(brush, left, top, width, height)
  const [across, down] = water === 'chop' ? [13, 7] : [30, 7]
  for (let row = 0; row * down < height; row++) {
    for (let cell = Math.floor(left / across) - 1; cell * across < left + width + across; cell++) {
      const roll = scatter(cell, row, 171)
      const x = cell * across - left + Math.floor(scatter(cell, row, 172) * across * 0.7)
      const y = top + row * down + Math.floor(scatter(cell, row, 173) * (down - 2))
      if (water === 'chop')
        point(brush, x, y, roll, now)
      else if (roll < 0.62)
        box(brush, roll < 0.08 ? TONES.shine : roll < 0.36 ? TONES.streak : TONES.dark, x + Math.round(Math.sin(now * 0.7 + roll * 9) * 2), y, 5 + Math.floor(roll * 14), 1)
    }
  }
}

/** It is so flat that there are clouds in it. */
function clouds(brush: Brush, left: number, top: number, width: number, height: number) {
  for (let cell = Math.floor(left / 96) - 1; cell * 96 < left + width; cell++) {
    const [x, y] = [cell * 96 - left + Math.floor(scatter(cell, 1, 176) * 40), top + 8 + Math.floor(scatter(cell, 2, 177) * Math.max(1, height - 34))]
    for (const [across, down, wide] of [[14, 0, 20], [4, 3, 44], [0, 6, 58], [10, 9, 38], [20, 12, 16]] as const)
      box(brush, TONES.streak, x + across, y + down, wide, 2)
  }
}

/** One little wave with a point on it, up and down by itself. */
function point(brush: Brush, x: number, y: number, roll: number, now: number) {
  const tall = Math.round(1.6 + 1.6 * Math.sin(now * 6 + roll * 40))
  if (tall < 1 || roll > 0.86)
    return box(brush, TONES.dark, x, y, 6, 1)
  box(brush, TONES.dark, x - 1, y + 1, 9, 1)
  for (let row = 0; row < tall; row++)
    box(brush, row === tall - 1 ? '#FFFFFF' : TONES.streak, x + 1 + row, y - row, 6 - row * 2, 1)
}

/** Long slow bands, one behind another, light on the side the sun is. */
function rollers(brush: Brush, left: number, top: number, width: number, height: number, now: number) {
  for (let y = 0; y < height; y += 2) {
    const start = -((((left - y * SLANT - now * ROLL) % APART) + APART) % APART)
    for (let x = start; x < width; x += APART) {
      const at = Math.round(x)
      box(brush, TONES.streak, at, top + y, 9, 2)
      box(brush, TONES.shine, at + 7, top + y, 2, 2)
      box(brush, TONES.dark, at + 14, top + y, 16, 2)
      box(brush, TONES.darkest, at + 17, top + y, 8, 2)
    }
  }
}
