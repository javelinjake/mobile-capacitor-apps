import type { GearId, PlaceId, PlasticId, Save, Village } from '../rules/types'
import type { Kind } from './kinds'
import type { Spot } from './walks'
import { buyGear, buyPlace, buySpool, gearCosts, hasOneSpare, takeSpare, whyNotGear, whyNotPlace, whyNotSpool } from '../rules/buying'
import { isDone } from '../rules/items'
import { bigEnough, stillToPrint } from '../rules/jobs'
import { waitsForTheVan } from './by-van'
import { plasticFor } from './kinds'
import { idlePrinters, platesWaiting } from './plates'
import { plasticWanted } from './printing'

/** What the player buys, in the order they want it: plastic for what is waiting, and then somewhere bigger to work. */

export interface Purchase {
  at: Spot
  buy: (save: Save) => Save
}

/** Pounds kept back for a spool when they buy anything else. */
const FOR_A_SPOOL = 20
/** Enough large ones to get through the eight pieces of the lens gear in a day and a night. */
const LARGE_FOR_THE_LENS = 3

/** Spools for the jobs in the notebook first, and then for the boxes. */
function spools(village: Village, save: Save, kind: Kind): Purchase[] {
  const wanted = plasticWanted(village, save, kind)
  const short = village.plastics.filter(({ id }) => save.spools[id] < wanted[id] && whyNotSpool(village, save, id) === null)
  if (short.length === 0 || waitsForTheVan(save, kind))
    return []
  const forJobs = save.asked.filter(id => stillToPrint(village, save, id) > 0).map((id): PlasticId => plasticFor(village, kind, id))
  return short
    .toSorted((a, b) => Number(forJobs.includes(b.id)) - Number(forJobs.includes(a.id)))
    .map(({ id, soldBy }) => ({ at: soldBy, buy: now => buySpool(village, now, id) }))
}

type Wish = { gear: GearId } | { place: PlaceId }

/** Somebody with only repairs and the stall to live on sees to the story first, and to getting about once that is paid for. */
const TREATS: Wish[] = [{ gear: 'bike' }, { gear: 'travelling-printer' }]

/** One of every kind of thing, and the biggest place there is, for as long as they are after any of it. */
export function hasBoughtEverything(village: Village, save: Save, kind: Kind): boolean {
  const has = (gear: GearId) => gear === 'small-printer' ? save.printers.filter(printer => printer.kind === 'small').length > 1 : save.gear.includes(gear)
  return save.place === village.places.at(-1)!.id && village.gear.every(({ id }) => kind.without.includes(id) || has(id))
}

/** Somebody who lives on what the repairs pay buys what the story needs and nothing for the fun of it. */
const NEEDED: Wish[] = [{ gear: 'backpack' }, { place: 'garage' }, { gear: 'large-printer' }, { place: 'shop' }, { place: 'works-1' }, { place: 'works-2' }]

/** What they are saving up for, the next thing first. */
function wishes(village: Village, save: Save, kind: Kind): Wish[] {
  const isCareful = kind.plates === 'none'
  const larges = save.printers.filter(printer => printer.kind === 'large').length
  if (kind.onlyRepairs)
    return NEEDED.filter(wish => larges === 0 || !('gear' in wish) || wish.gear !== 'large-printer')
  const list: (Wish | false)[] = [
    { gear: 'backpack' },
    // Another small one pays for itself when more is waiting than there are printers to put it on.
    (kind.buysEveryPrinter || platesWaiting(village, save, kind) > idlePrinters(save).length + 1) && { gear: 'small-printer' },
    { place: 'garage' },
    larges === 0 && { gear: 'large-printer' },
    ...isCareful ? [] : TREATS,
    { place: 'shop' },
    { place: 'works-1' },
    { place: 'works-2' },
    ...isCareful ? TREATS : [],
    larges < LARGE_FOR_THE_LENS && bigEnough(village, save, 'works-2') && !isDone(village, save, 'lens-gear') && { gear: 'large-printer' },
    // It is worth nothing to the story, and it is the last thing there is to buy.
    kind.buysEveryPrinter === true && { place: 'works-3' },
  ]
  return list.filter(wish => wish !== false).filter(wish => !('gear' in wish) || !kind.without.includes(wish.gear))
}

function granted(village: Village, save: Save, wish: Wish): Purchase | 'saving' | null {
  const [reason, costs] = 'gear' in wish
    ? [whyNotGear(village, save, wish.gear), gearCosts(village, save, wish.gear)]
    : [whyNotPlace(village, save, wish.place), village.places.find(({ id }) => id === wish.place)!.costs]
  if (reason === 'money' || (reason === null && save.cash < costs + FOR_A_SPOOL))
    return 'saving'
  if (reason !== null)
    return null
  return 'gear' in wish
    ? { at: village.gear.find(({ id }) => id === wish.gear)!.soldBy, buy: now => buyGear(village, now, wish.gear) }
    : { at: wish.place, buy: now => buyPlace(village, now, wish.place) }
}

/** The first thing they can have. They save for the one at the top, and do not fritter it away on the ones under it. */
export function toBuy(village: Village, save: Save, kind: Kind): Purchase[] {
  if (hasOneSpare(village, save))
    return [{ at: 'Pat', buy: now => takeSpare(village, now) }]
  const plastic = spools(village, save, kind)
  if (plastic.length > 0)
    return plastic
  for (const wish of wishes(village, save, kind)) {
    const purchase = granted(village, save, wish)
    if (purchase)
      return purchase === 'saving' ? [] : [purchase]
  }
  return []
}
