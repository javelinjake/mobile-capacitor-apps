import type { SiteId } from './ids'

/** Somewhere that was already down there. You dig past it, and the wall opens on to it. */
export interface Place {
  id: string
  site: SiteId
  /** How deep its floor is, in metres. */
  metres: number
}

export const PLACES: readonly Place[] = [
  { id: 'shelter', site: 'garden', metres: 6 },
  { id: 'tube', site: 'garden', metres: 32 },
  { id: 'crystals', site: 'garden', metres: 90 },
  { id: 'dinosaur', site: 'garden', metres: 230 },
  { id: 'lake', site: 'garden', metres: 640 },
  { id: 'ship', site: 'garden', metres: 2_100 },
  { id: 'record', site: 'garden', metres: 12_262 },
  { id: 'mushrooms', site: 'garden', metres: 160_000 },
  { id: 'middle', site: 'garden', metres: 6_371_000 },
  { id: 'flag', site: 'moon', metres: 5 },
  { id: 'cheese', site: 'moon', metres: 400 },
  { id: 'saucers', site: 'moon', metres: 30_000 },
]
