import type { Month } from './rules/calendar'
import type { Daylight } from './rules/types'
import { rules } from './rules/village'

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

/** What each stretch of the day looks like. When it comes round is by the month, in `rules.daylight`. */
const GOLD: Light = { colour: [255, 241, 220], lamps: 0, shadows: 1 }
const PLAIN: Light = { colour: [255, 255, 255], lamps: 0, shadows: 1 }
const ORANGE: Light = { colour: [255, 208, 160], lamps: 0, shadows: 2 }
const ROSE: Light = { colour: [226, 160, 178], lamps: 1, shadows: 1 }
const BLUE: Light = { colour: [120, 126, 196], lamps: 1, shadows: 1 }

/** Village minutes one light takes to turn into the next. */
export const LIGHT_CHANGES_OVER = 20

/** How far a change of light that began at `from` has got, from 0 to 1. */
const howFar = (minute: number, from: number) => Math.max(0, Math.min(1, (minute - from) / LIGHT_CHANGES_OVER))

function stretchesIn({ firstLight, goldUntil, orangeFrom, roseFrom, blueFrom }: Daylight): { from: number, light: Light }[] {
  return [
    ...(firstLight ? [{ from: 0, light: BLUE }] : []),
    { from: firstLight ?? 0, light: GOLD },
    { from: goldUntil, light: PLAIN },
    { from: orangeFrom, light: ORANGE },
    { from: roseFrom, light: ROSE },
    { from: blueFrom, light: BLUE },
  ]
}

/** The light at a time of day in a month: gold, plain, orange, rose, then blue, and blue again before it is up. Each one arrives gently. */
export function lightAt(minute: number, month: Month): Light {
  const stretches = stretchesIn(rules.daylight[month])
  const index = stretches.findLastIndex(({ from }) => minute >= from)
  const now = stretches[Math.max(0, index)]!
  const before = stretches[index - 1]
  const share = howFar(minute, now.from)
  if (!before || share >= 1)
    return now.light
  const mix = (from: number, to: number) => from + (to - from) * share
  return {
    colour: now.light.colour.map((part, channel) => Math.round(mix(before.light.colour[channel]!, part))) as Colour,
    lamps: mix(before.light.lamps, now.light.lamps),
    shadows: mix(before.light.shadows, now.light.shadows),
  }
}

/** How far the sky has turned to orange, to rose and to night, each from 0 to 1. For a picture that lays one sky over another, in step with the light. */
export function skyAt(minute: number, month: Month): { orange: number, rose: number, night: number } {
  const { firstLight, orangeFrom, roseFrom, blueFrom } = rules.daylight[month]
  // What is left of last night, before the sun is up.
  const stillDark = firstLight ? 1 - howFar(minute, firstLight) : 0
  return { orange: howFar(minute, orangeFrom), rose: howFar(minute, roseFrom), night: Math.max(stillDark, howFar(minute, blueFrom)) }
}
