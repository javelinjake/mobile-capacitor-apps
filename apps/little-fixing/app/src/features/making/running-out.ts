import type { PlasticId, Save } from '@ld/little-fixing-core'
import type { At, Wanted } from './wanted'
import { canOrder, plasticsByVan, village } from '@ld/little-fixing-core'
import { takesPlastic } from './wanted'

/** What this would use that has run out, and that the van could bring. */
export function runOut(save: Save, at: At, wanted: Wanted): PlasticId[] {
  const { plastic, finish, needed } = takesPlastic(village, save, at, wanted)
  if (finish)
    return []
  const byVan = plasticsByVan(village, save).map(({ id }) => id)
  return byVan.filter(id => (plastic === null || id === plastic) && save.spools[id] < needed)
}

/** There is something to order for this, and a way to. */
export const needsSome = (save: Save, at: At, wanted: Wanted): boolean => canOrder(save) && runOut(save, at, wanted).length > 0
