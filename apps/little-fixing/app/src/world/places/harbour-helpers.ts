import type { Save } from '@ld/little-fixing-core'
import type { Moment, Sprite } from './types'
import { isDone, isThere, rooms, village } from '@ld/little-fixing-core'

/** Said in every one of the harbour's files. */

export const isIn = (part: string) => (save: Save) => save.fitted[part] !== undefined
/** All eight pieces of the gear are up there, and the light is on. */
export const isLightOn = (save: Save) => isDone(village, save, 'lens-gear')

const honey = rooms.harbour.things.find(({ id }) => id === 'honey')!
/** Friday evenings, once the lanterns are up. The map has the stalls on it then, so the picture asks the map. */
export const isMarketOn = (save: Save) => isThere(save, honey)

const redBoat = rooms.harbour.things.find(({ id }) => id === 'hatch-catch')!
/** Out at sea for one night, and the map knows which. */
export const isRedBoatIn = (save: Save) => isThere(save, redBoat)

/** One thing that never changes. */
export const still = (name: string, x: number, feet: number, paint: () => HTMLCanvasElement, more: Partial<Sprite> = {}): Sprite => ({ name, x, feet, looks: { plain: paint }, ...more })
/** There only while something is so. */
export const whileIt = (is: (save: Save) => boolean) => ({ save }: Pick<Moment, 'save'>) => is(save) ? 'plain' : null
/** Half there while you are on one of the tiles behind it. */
export const seeThrough = (from: number, to: number, rows: readonly number[]) => ({ you }: Pick<Moment, 'you'>) => you.x >= from && you.x <= to && rows.includes(you.y) ? 0.45 : 1
/** Up a pixel and down a pixel, `seconds` each: anything afloat. */
export const bobs = (seconds: number, late = 0) => ({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>) => ({ x: 0, y: isCalm ? 0 : Math.floor((now + late) / seconds) % 2 })
/** Counts up through a round of so many seconds, from 0 to 1. Null when things should be calm. */
export const through = ({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>, seconds: number, late = 0) => isCalm ? null : (now + late) % seconds / seconds
