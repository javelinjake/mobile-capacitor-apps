import type { Village } from './types'
import designs from './designs.json'
import { extras } from './parts'
import quests from './quests.json'
import data from './village.json'

const written = data as unknown as Omit<Village, 'extras' | 'quests' | 'designs' | 'presents'>

/**
 * The 60 parts and the sets beside them, nine places, five plastics, and the numbers they go by. The JSON is the copy the game reads. How many a
 * bag holds is written there once, and put into its words here, so what it says over the counter is always true.
 */
export const village: Village = {
  ...written,
  extras,
  ...designs as unknown as Pick<Village, 'designs' | 'presents'>,
  quests: quests as unknown as Village['quests'],
  gear: written.gear.map(item => ({ ...item, goodFor: item.goodFor.replace('{carries}', String(written.rules.carrying[item.id])) })),
}

/** Its numbers, for the few rules that are never handed the village. */
export const { rules } = village
