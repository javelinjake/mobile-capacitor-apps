import type { Seats } from '../types'
import { GAME } from '../config'

/** The three sizes of archive wedding. */
export const VENUE_IDS = ['registry', 'hall', 'hotel'] as const
export type Venue = typeof VENUE_IDS[number]

export const VENUES: Record<Venue, { name: string, seats: Seats }> = {
  registry: { name: 'Registry office', seats: 6 },
  hall: { name: 'Village hall', seats: 8 },
  hotel: { name: 'Country hotel', seats: 10 },
}

export function archiveId(venue: Venue, number: number): string {
  return `${venue}-${String(number).padStart(2, '0')}`
}

/** Every archive wedding held at a venue, in order. */
export function archiveIds(venue: Venue): string[] {
  return Array.from({ length: GAME.archivePerSize }, (_, index) => archiveId(venue, index + 1))
}

export function isArchive(id: string): boolean {
  return VENUE_IDS.some(venue => id.startsWith(`${venue}-`))
}

/** "Village hall, wedding 7", or nothing for a wedding that is not in the archive. */
export function archiveTitle(id: string): string | undefined {
  const venue = VENUE_IDS.find(candidate => id.startsWith(`${candidate}-`))
  return venue === undefined ? undefined : `${VENUES[venue].name}, wedding ${Number(id.slice(venue.length + 1))}`
}

/** The first few in each size are free to try. The rest open with the purchase. */
export function isFreeArchive(id: string): boolean {
  return VENUE_IDS.some(venue => archiveIds(venue).slice(0, GAME.freeArchive).includes(id))
}

export const ARCHIVE_SIZE = VENUE_IDS.length * GAME.archivePerSize
