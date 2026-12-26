import type { Month } from './calendar'

/**
 * How far on the things people have planted are, month by month. Nobody waters them and nothing comes of them: this is
 * only so that what is drawn on the ground and what is said about it are never two different months.
 */

export type HowFar = 'out' | 'coming' | 'over' | 'bare'
export type Planted = 'beans' | 'pumpkins' | 'sunflowers' | 'lavender' | 'onions' | 'geraniums' | 'beds' | 'maize'

/** What each is when it is not out. May has all of them out at once, which is not how it goes, but it was May and they were pleased with it. */
const NOT_OUT: Record<Planted, Partial<Record<Month, HowFar>>> = {
  beans: { October: 'over', November: 'bare', December: 'bare', January: 'bare', February: 'bare', March: 'bare', April: 'coming' },
  pumpkins: { June: 'coming', July: 'coming', August: 'coming', November: 'bare', December: 'bare', January: 'bare', February: 'bare', March: 'bare', April: 'bare' },
  sunflowers: { June: 'coming', October: 'over', November: 'bare', December: 'bare', January: 'bare', February: 'bare', March: 'bare', April: 'bare' },
  lavender: { September: 'over', October: 'over', November: 'over', December: 'over', January: 'over', February: 'over', March: 'over', April: 'over' },
  onions: { December: 'over', January: 'over', February: 'over', March: 'over' },
  geraniums: { November: 'bare', December: 'bare', January: 'bare', February: 'bare', March: 'bare' },
  // Fitz plants it in any month at all, so there is always something up, if only under a jam jar.
  maize: { June: 'coming', October: 'over', November: 'bare', December: 'bare', January: 'bare', February: 'bare', March: 'bare', April: 'coming' },
  beds: { November: 'bare', December: 'bare', January: 'bare' },
}

/** From November until February they are all in the hive, keeping each other warm. */
export const areBeesIn = (month: Month) => ['November', 'December', 'January', 'February'].includes(month)

/** The same months. The café’s chairs are up on the table, and nobody has dug on the beach for weeks. */
export const isTooColdToSitOut = areBeesIn

export const howFarOn = (what: Planted, month: Month): HowFar => NOT_OUT[what][month] ?? 'out'
