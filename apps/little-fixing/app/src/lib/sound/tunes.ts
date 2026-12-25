import type { AreaId } from '@ld/little-fixing-core'
import type { Tune } from './notes'
import { LIGHTHOUSE, OBSERVATORY, PIER, STATION, WORKS } from './tunes/far'
import { ALLOTMENTS, HARBOUR, HOME, STREET } from './tunes/near'

/**
 * One tune for each of the nine places, every one made from a few bars of the organ's melody. They have to be good company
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
}
