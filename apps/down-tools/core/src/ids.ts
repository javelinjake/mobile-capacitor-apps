/** Everyone who can be hired, in the order they turn up. */
export const CREW_IDS = ['mole', 'dogs', 'nan', 'vac', 'kev', 'digger', 'pile', 'auger', 'laser', 'maureen'] as const
export type CrewId = typeof CREW_IDS[number]

/** What you work on yourself. */
export const GEAR_IDS = ['tool', 'bucket', 'grease'] as const
export type GearId = typeof GEAR_IDS[number]

/** Bought once, kept until the hole is filled in. */
export const KIT_IDS = [
  'gloves',
  'worms',
  'flask',
  'bone',
  'kneepads',
  'radio',
  'barrow',
  'sandwiches',
  'bags',
  'whistle',
  'hivis',
  'lumps',
  'skip',
  'diesel',
  'counterweight',
  'lorry',
  'gearbox',
  'biscuits',
  'goggles',
  'railway',
  'name',
  'megaphone',
  'foreman',
  'overtime',
] as const
export type KitId = typeof KIT_IDS[number]

/** Bought with know-how, and kept for good. */
export const PERK_IDS = ['arms', 'prices', 'mates', 'eye', 'start', 'nights', 'hours', 'rhythm'] as const
export type PerkId = typeof PERK_IDS[number]

/** Where a hole can be dug. */
export const SITE_IDS = ['garden', 'moon'] as const
export type SiteId = typeof SITE_IDS[number]
