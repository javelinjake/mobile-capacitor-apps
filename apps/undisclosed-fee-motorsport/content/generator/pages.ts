// The Wikipedia pages the motorsport content is built from. English Wikipedia, read through MediaWiki's own api.

/** The first and last World Championship seasons the content covers. */
export const FIRST_SEASON = 1950
export const LAST_SEASON = 2026

export const LIST_PAGES = {
  drivers: 'List of Formula One drivers',
  driversChampions: 'List of Formula One World Drivers\' Champions',
  constructorsChampions: 'List of Formula One World Constructors\' Champions',
  constructors: 'List of Formula One constructors',
  circuits: 'List of Formula One circuits',
  winners: 'List of Formula One Grand Prix winners',
} as const

/**
 * One page per season, for each race's circuit, winner, winning team and pole. "… Formula One season" exists for every
 * year: the 1950s to 1970s pages carry that title and later years redirect it to "… World Championship".
 */
export function seasonPage(year: number): string {
  return `${year} Formula One season`
}

export function allPages(): string[] {
  const seasons = Array.from({ length: LAST_SEASON - FIRST_SEASON + 1 }, (_, i) => seasonPage(FIRST_SEASON + i))
  return [...Object.values(LIST_PAGES), ...seasons]
}
