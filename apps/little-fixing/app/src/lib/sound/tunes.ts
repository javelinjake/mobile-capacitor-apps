import type { AreaId, Month } from '@ld/little-fixing-core'
import type { Tune } from './notes'
import { LIGHTHOUSE, OBSERVATORY, PIER, STATION, WORKS } from './tunes/far'
import { ALLOTMENTS, HARBOUR, HOME, STREET } from './tunes/near'
import { villageTunes } from './villages'

/**
 * One tune for each of the nine places and each village down the line, every one made from a few bars of the organ's melody. They have to be good company
 * for an hour, so each is mostly gaps, and ends with a few bars of nothing but the place itself. The melody is always the
 * first line.
 */
export const TUNES: Record<AreaId, Tune> = {
  home: HOME,
  street: STREET,
  harbour: HARBOUR,
  allotments: ALLOTMENTS,
  station: STATION,
  pier: PIER,
  works: WORKS,
  observatory: OBSERVATORY,
  lighthouse: LIGHTHOUSE,
  ...villageTunes,
}

/** When it is dark by tea time, every tune is a little slower and a whole step lower. They are the same ones. */
const DARK_MONTHS: readonly Month[] = ['November', 'December', 'January', 'February']
const DARK = { tempo: 0.92, key: -2 }
const inTheDark = Object.fromEntries(Object.entries(TUNES).map(([area, tune]) => [area, { ...tune, tempo: tune.tempo * DARK.tempo, key: tune.key + DARK.key }])) as Record<AreaId, Tune>

/** A place’s tune, for the time of year. The same object every time, so nothing starts again that is playing already. */
export const tuneFor = (area: AreaId, month: Month): Tune => (DARK_MONTHS.includes(month) ? inTheDark : TUNES)[area]
