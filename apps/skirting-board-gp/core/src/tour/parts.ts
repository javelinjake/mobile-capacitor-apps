import type { Surface } from '../track'

/**
 * Race parts: one won in each house on tour, kept for good, better with every level. They are fitted before a race and
 * change what the car is good at, so which ones to fit is a new question on every circuit. The names are in the app.
 */
export const PART_IDS = [
  'wide-tyres',
  'hill-gear',
  'rain-tyres',
  'slim-nose',
  'quick-clips',
  'rug-rollers',
  'cone-feeler',
  'spare-cell',
  'gravel-guard',
  'elbow-pads',
  'dust-filter',
  'gold-axle',
  'oil-scraper',
  'sun-shade',
  'toboggan',
  'soft-springs',
  'short-wheelbase',
  'mud-flaps',
  'long-legs',
  'pit-bell',
  'mountain-goat',
  'solar-roof',
  'big-horn',
  'silver-cog',
  'carpet-slippers',
  'tail-fin',
  'spiked-tyres',
  'steady-hands',
  'corner-lamp',
  'twin-cells',
  'all-weather',
  'feather-duster',
  'racing-line',
  'all-floor',
  'clean-air',
  'champions-key',
] as const
export type PartId = typeof PART_IDS[number]

/** A part on the car, at the level it had when it was fitted. */
export interface FittedPart {
  id: PartId
  level: number
}

/** What each level of a part adds, in percentage points. A minus on `swap` is time saved; anywhere else it is a price. */
export interface PartGain {
  straight?: number
  bend?: number
  climb?: number
  descent?: number
  traffic?: number
  range?: number
  swap?: number
  surfaces?: Partial<Record<Surface, number>>
}

export const PART_GAINS: Record<PartId, PartGain> = {
  'wide-tyres': { bend: 0.8 },
  'hill-gear': { climb: 3.5 },
  'rain-tyres': { surfaces: { wet: 2.6 } },
  'slim-nose': { straight: 0.8 },
  'quick-clips': { swap: -9 },
  'rug-rollers': { surfaces: { rug: 2.6 } },
  'cone-feeler': { surfaces: { cones: 2.4 } },
  'spare-cell': { range: 14 },
  'gravel-guard': { surfaces: { gravel: 2.6 } },
  'elbow-pads': { traffic: 2.6 },
  'dust-filter': { surfaces: { dust: 2.6 } },
  'gold-axle': { straight: 0.5, bend: 0.5 },
  'oil-scraper': { surfaces: { oil: 2.8 } },
  'sun-shade': { surfaces: { sun: 2.4 } },
  'toboggan': { descent: 3.2, straight: 0.3 },
  'soft-springs': { surfaces: { cones: 2, rug: 2 } },
  'short-wheelbase': { bend: 1.3, straight: -0.4 },
  'mud-flaps': { surfaces: { wet: 2, gravel: 2 } },
  'long-legs': { straight: 1.3, bend: -0.4 },
  'pit-bell': { swap: -6, range: 8 },
  'mountain-goat': { climb: 3, surfaces: { gravel: 2, dust: 1 } },
  'solar-roof': { range: 9, surfaces: { sun: 2 } },
  'big-horn': { traffic: 3.2, straight: 0.2 },
  'silver-cog': { straight: 0.6, bend: 0.6 },
  'carpet-slippers': { surfaces: { rug: 2.4, dust: 2 } },
  'tail-fin': { straight: 0.9, descent: 1.5 },
  'spiked-tyres': { surfaces: { oil: 2.4, wet: 2.2 } },
  'steady-hands': { swap: -6, traffic: 2 },
  'corner-lamp': { bend: 0.9, surfaces: { cones: 1.2 } },
  'twin-cells': { range: 18 },
  'all-weather': { surfaces: { wet: 1.8, sun: 1.8, dust: 1.8 } },
  'feather-duster': { surfaces: { dust: 2.8 }, climb: 1.5 },
  'racing-line': { bend: 1, straight: 0.3 },
  'all-floor': { surfaces: { rug: 1.9, gravel: 1.9, oil: 1.9 } },
  'clean-air': { straight: 1, traffic: 1 },
  'champions-key': { straight: 0.7, bend: 0.7 },
}
