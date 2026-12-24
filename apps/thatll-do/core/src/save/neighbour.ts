import type { Save } from './save'
import { hasNoAds } from '../dogs/dogs'
import { MOST_SHEEP } from '../fields'

/** `always`: No ads is theirs. `today`: the free one for today has not been used. `ad`: it costs one advert. */
export type NeighbourTerms = 'always' | 'today' | 'ad'

/** No ads is offered after this many goes at asking the neighbour. Once. */
const OFFERED_AFTER = 3

export function neighbourTerms(save: Save, today: string): NeighbourTerms {
  if (hasNoAds(save))
    return 'always'
  return save.neighbour.freeUsedOn === today ? 'ad' : 'today'
}

/** How many the neighbour could bring back now: only the strays from the field just finished, and only once. */
export function straysOut(save: Save): number {
  return save.last && !save.last.fetched ? save.last.lost : 0
}

/** The neighbour goes out and brings back exactly what was lost. Asking twice brings nobody extra. */
export function neighbourFetches(save: Save, today: string): Save {
  const strays = straysOut(save)
  if (!save.last || strays === 0)
    return save
  const isFreeToday = neighbourTerms(save, today) === 'today'
  return {
    ...save,
    flock: Math.min(MOST_SHEEP, save.flock + strays),
    last: { ...save.last, fetched: true },
    neighbour: {
      ...save.neighbour,
      uses: save.neighbour.uses + 1,
      ...(isFreeToday ? { freeUsedOn: today } : {}),
    },
  }
}

export function shouldOfferNoAds(save: Save): boolean {
  return save.neighbour.uses >= OFFERED_AFTER && !save.neighbour.offered && !hasNoAds(save)
}
