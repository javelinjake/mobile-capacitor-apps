import type { Save } from '../rules/types'
import type { Use } from './types'

/** Said on nearly every map, and by the pictures of them. */

/** Whether a part has ever gone in, however the first one is doing now. */
export const isIn = (part: string) => (save: Save): boolean => save.fitted[part] !== undefined

/** Something to look at that says the same all year, in as many boxes as it takes. */
export const look = (label: string, ...says: string[]): Use => ({ kind: 'look', label, says })
