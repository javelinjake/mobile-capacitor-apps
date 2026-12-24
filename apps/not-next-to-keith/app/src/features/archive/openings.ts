import type { Save, Venue } from '@ld/not-next-to-keith-core'
import { archiveIds, isFreeArchive, isSolvedAlready, VENUE_IDS } from '@ld/not-next-to-keith-core'
import { shopMode } from '@/lib/services/shop'

/** The weddings to list at a venue. With no way to buy the rest, only the ones that open are listed. */
export function weddingsAt(venue: Venue, save: Save): string[] {
  const all = archiveIds(venue)
  return save.noAds || shopMode() !== 'none' ? all : all.filter(isFreeArchive)
}

export function solvedAt(venue: Venue, save: Save): number {
  return archiveIds(venue).filter(id => isSolvedAlready(save, id)).length
}

export function howManyListed(save: Save): number {
  return VENUE_IDS.reduce((total, venue) => total + weddingsAt(venue, save).length, 0)
}
