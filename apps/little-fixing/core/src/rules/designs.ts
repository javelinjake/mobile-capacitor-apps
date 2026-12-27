import type { Design, Save, Village } from './types'
import { findItem } from './items'

/**
 * Drawings of things nobody needs: a toast rack, a bee, a tram that fits in your hand. You know one as soon as its id is in
 * `save.designs`, wherever it came from: something you took apart, a side quest, your housewarming, a village or a big day.
 * From then on you can print it whenever you like, for the stall, for the notice board, to give away or to keep.
 */

export const isDesign = ({ designs }: Village, id: string): boolean => designs.some(design => design.id === id)

/** The ones you know, in the order you came by them. One this version of the game has never heard of is left alone. */
export function yourDesigns({ designs }: Village, save: Pick<Save, 'designs'>): Design[] {
  return save.designs.flatMap(id => designs.find(design => design.id === id) ?? [])
}

/** The same, as things to print. */
export const designsToPrint = (village: Village, save: Pick<Save, 'designs'>) => yourDesigns(village, save).map(({ id }) => findItem(village, id))
