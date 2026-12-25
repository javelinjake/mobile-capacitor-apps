/** The village clock as words, and the colour of the light at that time. */

/** 487 is "8:07am". Past midnight carries on: 1,470 is "12:30am". */
export function clockWords(minute: number): string {
  const hour = Math.floor(minute / 60) % 24
  return `${hour % 12 || 12}:${String(Math.floor(minute) % 60).padStart(2, '0')}${hour < 12 ? 'am' : 'pm'}`
}

export type Colour = [red: number, green: number, blue: number]

export interface Light {
  /** The whole village is multiplied by this. White changes nothing. */
  colour: Colour
  /** How far the lamps are lit, from 0 to 1. */
  lamps: number
  /** How long the shadows are: 1 is normal, 2 is late afternoon. */
  shadows: number
}

const BANDS: { from: number, light: Light }[] = [
  { from: 7 * 60, light: { colour: [255, 241, 220], lamps: 0, shadows: 1 } },
  { from: 10 * 60, light: { colour: [255, 255, 255], lamps: 0, shadows: 1 } },
  { from: 16 * 60, light: { colour: [255, 208, 160], lamps: 0, shadows: 2 } },
  { from: 19 * 60, light: { colour: [226, 160, 178], lamps: 1, shadows: 1 } },
  { from: 21 * 60, light: { colour: [120, 126, 196], lamps: 1, shadows: 1 } },
]

/** Village minutes one light takes to turn into the next. */
export const LIGHT_CHANGES_OVER = 20

/** The light at a time of day: gold, plain, orange, rose, then blue. Each one arrives gently. */
export function lightAt(minute: number): Light {
  const index = BANDS.findLastIndex(band => minute >= band.from)
  const now = BANDS[Math.max(0, index)]!
  const before = BANDS[index - 1]
  const share = Math.min(1, (minute - now.from) / LIGHT_CHANGES_OVER)
  if (!before || share >= 1)
    return now.light
  const mix = (from: number, to: number) => from + (to - from) * share
  return {
    colour: now.light.colour.map((part, channel) => Math.round(mix(before.light.colour[channel]!, part))) as Colour,
    lamps: mix(before.light.lamps, now.light.lamps),
    shadows: mix(before.light.shadows, now.light.shadows),
  }
}
