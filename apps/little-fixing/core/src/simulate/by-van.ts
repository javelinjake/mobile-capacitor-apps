import type { Slip } from '../rules/deliveries'
import type { PlasticId, Save, Village } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { BLANK_SLIP, canOrder, onTheStep, openParcel, PATS_VAN, placeOrder, plasticsByVan, spoolsOn, whyNotOrder } from '../rules/deliveries'
import { helpers, KEPT_BACK } from '../rules/helpers'
import { canGo } from '../rules/jobs'
import { printsInASpool } from '../rules/rewards'
import { plasticWanted } from './printing'

/** Somebody who orders their filament from the notebook the day before, and never goes out for a spool they can wait for. */

/** Real seconds to hear about the van, to fill in a slip, and to open what came. */
export const VAN_TAKES = { hear: 14, order: 12, open: 6 }
/** They like to have this many prints of everything over what is waiting, and over what helpers keep back. */
const IN_HAND = 6

/** Pat's scene about the van. The simulation plays no scenes, so this is the one thing it says that matters. */
export function vanErrands(village: Village, save: Save, { ordersAhead }: Kind): Errand[] {
  const isNews = ordersAhead && !canOrder(save) && save.day >= village.rules.deliveries.fromDay && canGo(save, 'street')
  return [
    ...(isNews ? [{ at: 'Pat' as const, seconds: VAN_TAKES.hear, act: (now: Save) => ({ ...now, seen: [...now.seen, PATS_VAN] }) }] : []),
    ...(onTheStep(save).length > 0 ? [{ at: 'step' as const, seconds: VAN_TAKES.open, act: (now: Save) => openParcel(village, now) }] : []),
  ]
}

/** One more, always of whatever there is least of once what is waiting has been printed, until there is enough of everything. */
function slipFor(village: Village, save: Save, kind: Kind): Slip {
  const { spoolsGoIn, mostSpools } = village.rules.deliveries
  const wanted = plasticWanted(village, save, kind)
  const enough = IN_HAND + (helpers(village, save).some(who => who === 'Bex' || who === 'Dev') ? KEPT_BACK : 0)
  const left = plasticsByVan(village, save).map(({ id }) => ({ id, prints: save.spools[id] - wanted[id] }))
  const spools: Partial<Record<PlasticId, number>> = {}
  let slip = BLANK_SLIP
  while (spoolsOn(slip) < mostSpools && left.some(({ prints }) => prints < enough)) {
    for (let count = 0; count < spoolsGoIn; count++) {
      const least = left.reduce((best, each) => each.prints < best.prints ? each : best)
      spools[least.id] = (spools[least.id] ?? 0) + 1
      least.prints += printsInASpool(save)
    }
    const more: Slip = { spools: { ...spools }, finishes: {} }
    if (whyNotOrder(village, save, more))
      break
    slip = more
  }
  return slip
}

/** Fills in a slip wherever they are, in time for today's van. One parcel at a time. */
export function orderAhead(village: Village, save: Save, kind: Kind): Save {
  const isInTime = save.minute < village.rules.deliveries.vanGoes
  if (!kind.ordersAhead || !canOrder(save) || !isInTime || save.deliveries.length > 0)
    return save
  return placeOrder(village, save, slipFor(village, save, kind))
}

/** Some is coming, or on the step already, so there is no going to a counter. Without the money for three they still do. */
export const waitsForTheVan = (save: Save, { ordersAhead }: Kind) => ordersAhead && save.deliveries.length > 0
