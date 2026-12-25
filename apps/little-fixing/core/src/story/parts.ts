import type { Save } from '../rules/types'
import type { PartWords } from './types'
import { allotmentParts } from './parts/allotments'
import { harbourParts } from './parts/harbour'
import { hillParts } from './parts/hill'
import { homeParts } from './parts/home'
import { pierParts } from './parts/pier'
import { stationParts } from './parts/station'
import { streetParts } from './parts/street'
import { worksParts } from './parts/works'
import { villageParts } from './villages'

/** Everything said about each of the 60 parts, and about each one down the line, by part. */
export const partWords: Record<string, PartWords> = {
  ...homeParts,
  ...streetParts,
  ...harbourParts,
  ...allotmentParts,
  ...pierParts,
  ...stationParts,
  ...worksParts,
  ...hillParts,
  ...villageParts,
}

/**
 * The note under the works door is not signed. Until you have met whoever wrote it, nothing on any page says who wants the
 * knob: not the notebook, not the printer, and not the money.
 */
export function isUnsigned(save: Pick<Save, 'seen'>, id: string): boolean {
  return id === 'telescope-focus-knob' && !save.seen.includes('meeting-ida')
}
