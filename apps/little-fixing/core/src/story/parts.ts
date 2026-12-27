import type { Save } from '../rules/types'
import type { PartWords } from './types'
import { FOR_THE_SKERRY, hasMetMerrin } from '../rules/other-light'
import { chapterParts } from './chapters'
import { allotmentParts } from './parts/allotments'
import { harbourParts } from './parts/harbour'
import { hillParts } from './parts/hill'
import { homeParts } from './parts/home'
import { houseParts } from './parts/house'
import { pierParts } from './parts/pier'
import { stationParts } from './parts/station'
import { streetParts } from './parts/street'
import { worksParts } from './parts/works'
import { questParts } from './quests'
import { villageParts } from './villages'

/** Everything said about each part there is, by part: the 60, the rest of your house, what side quests have you make, what is broken down the line, and what comes with a chapter. */
export const partWords: Record<string, PartWords> = {
  ...homeParts,
  ...streetParts,
  ...harbourParts,
  ...allotmentParts,
  ...pierParts,
  ...stationParts,
  ...worksParts,
  ...hillParts,
  ...houseParts,
  ...questParts,
  ...villageParts,
  ...chapterParts,
}

/**
 * The note under the works door is not signed. Until you have met whoever wrote it, nothing on any page says who wants the
 * knob: not the notebook, not the printer, and not the money. Nor is there a name yet for whoever is across the water.
 */
export function isUnsigned(save: Pick<Save, 'seen'>, id: string): boolean {
  return (id === 'telescope-focus-knob' && !save.seen.includes('meeting-ida')) || (id === FOR_THE_SKERRY && !hasMetMerrin(save))
}
