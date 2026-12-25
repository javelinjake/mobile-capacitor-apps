import type { Light, Save } from '@ld/little-fixing-core'
import type { Moment, Sprite } from './types'
import { monthOf, skyAt } from '@ld/little-fixing-core'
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

const skyNow = ({ minute, day }: Save) => skyAt(minute, monthOf(day))
/** How far the sky has turned to gold, then to rose, then to night, from 0 to 1. They go with the light, so they go with the month. */
export const isGold = ({ save }: Pick<Moment, 'save'>) => skyNow(save).orange
export const isDusk = ({ save }: Pick<Moment, 'save'>) => skyNow(save).rose
export const isNight = ({ save }: Pick<Moment, 'save'>) => skyNow(save).night

/** Nearer the stars, so the nights are not as dark. Everywhere else it is [120, 126, 196]. */
export function starlight(save: Save, { colour: [red, green, blue], lamps, shadows }: Light): Light {
  const share = skyNow(save).night
  return { colour: [Math.round(red + 26 * share), Math.round(green + 30 * share), Math.round(blue + 30 * share)], lamps, shadows }
}
