import type { Moment, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'

/** Said in the files of nearly every place. */

/** Whether a part has gone in, asked of the moment a picture is drawn. */
export const isInBy = (part: string) => ({ save }: Pick<Moment, 'save'>) => isIn(part)(save)

/** One thing that never changes. */
export const still = (name: string, x: number, feet: number, paint: () => HTMLCanvasElement, more: Partial<Sprite> = {}): Sprite => ({ name, x, feet, looks: { plain: paint }, ...more })
