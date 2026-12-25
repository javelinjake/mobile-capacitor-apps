import type { Village } from './types'
import data from './village.json'

const written = data as Village

/**
 * The 60 parts, nine places, five plastics, and the numbers they go by. The JSON is the copy the game reads. How many a
 * bag holds is written there once, and put into its words here, so what it says over the counter is always true.
 */
export const village: Village = {
  ...written,
  gear: written.gear.map(item => ({ ...item, goodFor: item.goodFor.replace('{carries}', String(written.rules.carrying[item.id])) })),
}

/** Its numbers, for the few rules that are never handed the village. */
export const { rules } = village
