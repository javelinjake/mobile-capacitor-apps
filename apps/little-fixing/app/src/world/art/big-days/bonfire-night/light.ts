import type { Rgb } from '../../kit/glow'
import { dotAt } from '../../kit/glow'

/**
 * Light on a dark sky: a square of numbers for every pixel, that sparks are drawn into and that fades by itself, so that
 * whatever moves leaves a trail. Nothing in here knows what a firework is.
 *
 * It can only ever fade slowly, so nowhere can go bright and dark and bright again in a hurry. That is what keeps the whole
 * night under three flashes a second, and `bonfire-light.spec.ts` counts them.
 */

/** Red, green and blue for every pixel, from nought up to about one. */
export interface Light {
  width: number
  height: number
  values: Float32Array
  /** Which rows have anything in them, first and last, so that an old phone need not look through the dark ones. */
  rows: { from: number, to: number }
}

const NO_ROWS = { from: Number.POSITIVE_INFINITY, to: -1 }
export const createLight = (width: number, height: number): Light => ({ width, height, values: new Float32Array(width * height * 3), rows: { ...NO_ROWS } })

/** Too faint to see. It is put out altogether, so that a dark sky costs nothing. */
const FAINT = 0.004

/** Everything there fades. `half` is how many seconds it takes to be half as bright. */
export function fade(light: Light, seconds: number, half: number) {
  const { width, values, rows } = light
  const left = 0.5 ** (seconds / half)
  const still = { ...NO_ROWS }
  for (let row = rows.from; row <= rows.to; row++) {
    let isLit = false
    for (let index = row * width * 3; index < (row + 1) * width * 3; index++) {
      const value = values[index]!
      if (value !== 0) {
        values[index] = value < FAINT ? 0 : value * left
        isLit = true
      }
    }
    if (isLit) {
      still.from = Math.min(still.from, row)
      still.to = row
    }
  }
  light.rows = still
}

/** One pixel as bright as this, unless it is brighter already: so sparks that cross do not burn a hole. */
export function spot({ width, height, values, rows }: Light, x: number, y: number, [red, green, blue]: Rgb, strength: number) {
  const [across, down] = [Math.floor(x), Math.floor(y)]
  if (across < 0 || down < 0 || across >= width || down >= height)
    return
  rows.from = Math.min(rows.from, down)
  rows.to = Math.max(rows.to, down)
  const index = (down * width + across) * 3
  values[index] = Math.max(values[index]!, red * strength)
  values[index + 1] = Math.max(values[index + 1]!, green * strength)
  values[index + 2] = Math.max(values[index + 2]!, blue * strength)
}

/** From where a spark was to where it is, so that a fast one leaves a line and not a row of dots. */
export function streak(light: Light, from: { x: number, y: number }, to: { x: number, y: number }, colour: Rgb, strength: number) {
  const steps = Math.min(24, Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)))))
  for (let step = 1; step <= steps; step++)
    spot(light, from.x + (to.x - from.x) * step / steps, from.y + (to.y - from.y) * step / steps, colour, strength)
}

/** How many pixels of sky go into one of the glow, each way. */
const COARSE = 6

/** The glow in the air round whatever is bright: the same light, small and smudged. */
export interface Glow { across: number, down: number, values: Float32Array, spare: Float32Array }

export function createGlow({ width, height }: { width: number, height: number }): Glow {
  const [across, down] = [Math.ceil(width / COARSE) + 1, Math.ceil(height / COARSE) + 1]
  return { across, down, values: new Float32Array(across * down * 3), spare: new Float32Array(across * down * 3) }
}

/** Smudges a line of it, along or down, by the three on each side. */
function smudge(from: Float32Array, to: Float32Array, lines: number, long: number, step: number, next: number) {
  for (let line = 0; line < lines; line++) {
    for (let at = 0; at < long; at++) {
      for (let part = 0; part < 3; part++) {
        let sum = 0
        for (let away = -3; away <= 3; away++)
          sum += from[(line * next + Math.min(long - 1, Math.max(0, at + away)) * step) * 3 + part]! * (4 - Math.abs(away))
        to[(line * next + at * step) * 3 + part] = sum / 16
      }
    }
  }
}

/** Finds the glow again from the lights there are now. */
export function gather(glow: Glow, lights: readonly Light[], strength: number) {
  const { across, down, values, spare } = glow
  values.fill(0)
  for (const { width, values: from, rows } of lights) {
    for (let y = rows.from; y <= rows.to; y++) {
      const row = Math.floor(y / COARSE) * across
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 3
        const cell = (row + Math.floor(x / COARSE)) * 3
        if (from[index] !== 0 || from[index + 1] !== 0 || from[index + 2] !== 0) {
          values[cell] = values[cell]! + from[index]!
          values[cell + 1] = values[cell + 1]! + from[index + 1]!
          values[cell + 2] = values[cell + 2]! + from[index + 2]!
        }
      }
    }
  }
  const share = strength / (COARSE * COARSE)
  for (let index = 0; index < values.length; index++)
    values[index] = Math.min(1.2, values[index]! * share)
  // Twice over, so that it is round.
  for (let time = 0; time < 2; time++) {
    smudge(values, spare, down, across, 1, across)
    smudge(spare, values, across, down, across, 1)
  }
}

/** The edge of a glow is only a dot here and there, and looks like dust. It stops before that. */
const DUST = 0.03
/** How far the glow gets from whatever made it, in rows. */
const REACH = COARSE * 7
/** How many steps of brightness there are, between dark and light. Few enough to see the dots. */
const STEPS = 9
const step = (value: number, dot: number) => value <= 0 ? 0 : Math.floor(Math.min(1, value) * STEPS + dot) / STEPS * 255

/**
 * Puts it all into a picture, ready to be laid over a dark sky with `lighter`: in dotted steps, like everything else painted
 * here. White is only for the middle of something very bright.
 */
export function develop(image: ImageData, lights: readonly [Light, Light], glow: Glow) {
  const { width, height, data } = image
  const [quick, slow] = [lights[0].values, lights[1].values]
  const from = Math.min(lights[0].rows.from, lights[1].rows.from) - REACH
  const to = Math.max(lights[0].rows.to, lights[1].rows.to) + REACH
  for (let y = 0; y < height; y++) {
    if (y < from || y > to) {
      data.fill(0, y * width * 4, (y + 1) * width * 4)
      continue
    }
    for (let x = 0; x < width; x++) {
      const [at, into] = [(y * width + x) * 3, (y * width + x) * 4]
      const dot = dotAt(x, y)
      // The glow is six times too big, and the dots hide where one square of it stops.
      const cell = (Math.floor(y / COARSE + dotAt(x + 1, y + 2)) * glow.across + Math.floor(x / COARSE + dotAt(x + 2, y + 1))) * 3
      data[into] = step(glow.values[cell]! - DUST + quick[at]! + slow[at]!, dot)
      data[into + 1] = step(glow.values[cell + 1]! - DUST + quick[at + 1]! + slow[at + 1]!, dot)
      data[into + 2] = step(glow.values[cell + 2]! - DUST + quick[at + 2]! + slow[at + 2]!, dot)
      data[into + 3] = 255
    }
  }
}

/** What the whole sky comes to, for lighting up the people under it. */
export function overall({ values }: Glow): Rgb {
  const sum = [0, 0, 0]
  for (let index = 0; index < values.length; index++)
    sum[index % 3] = sum[index % 3]! + values[index]!
  const cells = values.length / 3
  return [sum[0]! / cells, sum[1]! / cells, sum[2]! / cells]
}
