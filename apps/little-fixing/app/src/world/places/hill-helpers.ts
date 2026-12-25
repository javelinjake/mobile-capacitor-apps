import type { Light, Save } from '@ld/little-fixing-core'
import type { Moment, Sprite } from './types'
import { LIGHT_CHANGES_OVER } from '@ld/little-fixing-core'
import { takeTurns } from './types'

/** Said in every one of the hill's files, and the lighthouse's. */

export const isIn = (part: string) => (save: Save) => save.fitted[part] !== undefined

/** One thing that never changes. */
export const still = (name: string, x: number, feet: number, paint: () => HTMLCanvasElement, more: Partial<Sprite> = {}): Sprite => ({ name, x, feet, looks: { plain: paint }, ...more })

/** Frames that take turns, for as long as something is so. */
export function looping(paint: (frame: number) => HTMLCanvasElement, frames: number, seconds: number, isThere: (moment: Moment) => boolean = () => true): Pick<Sprite, 'looks' | 'now'> {
  return {
    looks: name => paint(Number(name)),
    now: moment => isThere(moment) ? String(takeTurns(moment, frames, seconds)) : null,
  }
}

/** The three times the sky changes, in minutes. */
const GOLD = 16 * 60
const DUSK = 19 * 60
const DARK = 21 * 60

const since = (minute: number, from: number) => Math.max(0, Math.min(1, (minute - from) / LIGHT_CHANGES_OVER))
/** How far the sky has turned to gold, then to rose, then to night, from 0 to 1. They go with the light. */
export const isGold = ({ save }: Pick<Moment, 'save'>) => since(save.minute, GOLD)
export const isDusk = ({ save }: Pick<Moment, 'save'>) => since(save.minute, DUSK)
export const isNight = ({ save }: Pick<Moment, 'save'>) => since(save.minute, DARK)

/** Nearer the stars, so the nights are not as dark. Everywhere else it is [120, 126, 196]. */
export function starlight({ minute }: Save, { colour: [red, green, blue], lamps, shadows }: Light): Light {
  const share = since(minute, DARK)
  return { colour: [Math.round(red + 26 * share), Math.round(green + 30 * share), Math.round(blue + 30 * share)], lamps, shadows }
}
