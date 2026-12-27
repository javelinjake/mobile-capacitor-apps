import type { AreaId, GearId, PlaceId, PlasticId, Save, Seller, Village } from './types'
import { boxesToLay, plasticToFinish } from './boxes'
import { printsLeft } from './finishes'
import { find, forSale, isDone, salePlastic, uses } from './items'
import { bigEnough, canGo, stillToPrint } from './jobs'
import { roomForPrinters } from './printers'
import { hasStall } from './printing'
import { printsInASpool } from './rewards'
import { cardHandedIn, isNextSpoolFree, stamped } from './stamp-card'
import { bank } from './takings'

/** Spools, printers, and somewhere bigger to put them. Money never goes below nothing. */

/** A large printer does not go up the stairs to the box room. */
const LARGE_PRINTER_NEEDS: PlaceId = 'garage'
const SELLS_IN: Record<Seller, AreaId> = { Pat: 'street', Dov: 'harbour' }

/** Why something cannot be bought. */
export type WhyNotBuy = 'got-it' | 'shut' | 'not-yet' | 'not-next' | 'no-room' | 'last-space' | 'money'

/** What to tell the player for each reason. */
export const WHY_NOT_BUY_WORDS: Record<WhyNotBuy, string> = {
  'got-it': 'You’ve got that covered already.',
  'shut': 'There’s no way in there yet.',
  'not-yet': 'Dov can’t get to it until his reel has a handle again.',
  'not-next': 'You’d rattle about in there. Somewhere a bit smaller first.',
  'no-room': 'There’s no room for one of those where you work now.',
  'last-space': 'Keep the last space. One day you’ll want something bigger in it.',
  'money': 'That’s more than you’ve got.',
}

function whyNotFrom(village: Village, save: Save, seller: Seller, needs: string | undefined, costs: number): WhyNotBuy | null {
  if (!canGo(save, SELLS_IN[seller]))
    return 'shut'
  if (needs && !isDone(village, save, needs))
    return 'not-yet'
  return save.cash < costs ? 'money' : null
}

export const plasticCalled = (village: Village, id: PlasticId) => village.plastics.find(candidate => candidate.id === id)!
const gearCalled = (village: Village, id: GearId) => village.gear.find(candidate => candidate.id === id)!

/** What a spool costs over the counter just now: nothing at all when your card is full. */
export function spoolCosts(village: Village, save: Save, plastic: PlasticId): number {
  return isNextSpoolFree(village, save) ? 0 : plasticCalled(village, plastic).costs
}

/** Why you cannot buy a spool, or null when you can. Dov has no nylon to sell until you mend his reel. */
export function whyNotSpool(village: Village, save: Save, plastic: PlasticId): WhyNotBuy | null {
  const { soldBy } = plasticCalled(village, plastic)
  return whyNotFrom(village, save, soldBy, plastic === 'Nylon' ? 'reel-handle' : undefined, spoolCosts(village, save, plastic))
}

/** One spool, now, and a stamp for it. The free one takes the stamps back off the card. */
export function buySpool(village: Village, save: Save, plastic: PlasticId): Save {
  if (whyNotSpool(village, save, plastic))
    return save
  const name = `Spool of ${plastic}`
  const after = addSpool(save, plastic)
  if (isNextSpoolFree(village, save))
    return bank(cardHandedIn(village, after), { what: 'bought', name, count: 1, money: 0 })
  return bank(stamped(after), { what: 'bought', name, count: 1, money: -plasticCalled(village, plastic).costs })
}

export function addSpool(save: Save, plastic: PlasticId, count = 1): Save {
  return { ...save, spools: { ...save.spools, [plastic]: save.spools[plastic] + printsInASpool(save) * count } }
}

/** Whether you have the plastic for each thing there is to print right now, on the printers you have. */
function couldPrint(village: Village, save: Save): boolean[] {
  const things = forSale(village, save)
  const hasLarge = save.printers.some(({ kind }) => kind === 'large')
  const jobs = save.asked.filter(id => stillToPrint(village, save, id) > 0).map(id => find(village, id)).filter(({ big }) => !big || hasLarge)
  // A plate wants enough for everything on it, and so does what is left of a box, or it could never be posted.
  const plates = save.plates.map(plate => printsLeft(save, plate) >= plate.things.length)
  const boxes = boxesToLay(save).map(box => save.spools[box.plastic] >= plasticToFinish(village, save, box))
  const copies = hasStall(save) ? things : []
  // Any plastic does for a job: the wrong one pays just the same.
  const most = Math.max(...Object.values(save.spools))
  return [...jobs.map(part => most >= uses(part)), ...plates, ...boxes, ...copies.map(item => save.spools[salePlastic(village, save, item.id)] >= uses(item))]
}

/**
 * Pat has one going spare, whenever you could not print a thing and cannot pay for a spool. If nobody wants anything
 * printed just now, that means having no plastic at all.
 */
export function hasOneSpare(village: Village, save: Save): boolean {
  const cheapest = Math.min(...village.plastics.filter(({ soldBy }) => soldBy === 'Pat').map(({ id }) => spoolCosts(village, save, id)))
  if (save.cash >= cheapest || !canGo(save, SELLS_IN.Pat))
    return false
  const things = couldPrint(village, save)
  return things.length > 0 ? !things.includes(true) : Object.values(save.spools).every(prints => prints === 0)
}

/**
 * Which one it is: the plastic for the first plate you have waiting, or else the oldest box you have not seen to, because
 * everybody knows what those are made in. PLA when there is neither. Never picked by the job in hand, which would give
 * away what suits it, and any plastic at all will do to get a job paid.
 */
export function spareSpool(save: Save): PlasticId {
  // One in a finish wants more of that, which is nothing Pat has.
  return (save.plates.find(({ finish }) => !finish) ?? boxesToLay(save)[0])?.plastic ?? 'PLA'
}

export function takeSpare(village: Village, save: Save): Save {
  return hasOneSpare(village, save) ? addSpool(save, spareSpool(save)) : save
}

/** What it costs today. A small printer is dearer each time. */
export function gearCosts(village: Village, save: Save, id: GearId): number {
  const { costs } = gearCalled(village, id)
  if (id !== 'small-printer')
    return costs
  // The first small printer was yours to begin with.
  const bought = save.printers.filter(({ kind }) => kind === 'small').length - 1
  return Math.round(costs * ((100 + village.rules.printers.nextSmallOneDearerBy) / 100) ** Math.max(0, bought))
}

/**
 * Whether a printer would go in. From the garage up, the last space is kept until there is a large printer to put in it.
 * Without that, a shop full of small ones could never make the crank that opens the works, and there would be nowhere
 * bigger to move to. A save from when there was room for more can have filled that space already, so the first large one
 * always goes in.
 */
function whyNoRoom(village: Village, save: Save, id: GearId): WhyNotBuy | null {
  const room = roomForPrinters(village, save)
  const isUpstairs = !bigEnough(village, save, LARGE_PRINTER_NEEDS)
  const needsOne = !isUpstairs && !save.printers.some(({ kind }) => kind === 'large')
  if (id === 'large-printer' && needsOne)
    return null
  if (room <= 0 || (id === 'large-printer' && isUpstairs))
    return 'no-room'
  return id === 'small-printer' && needsOne && room === 1 ? 'last-space' : null
}

/** Why you cannot buy it, or null when you can. */
export function whyNotGear(village: Village, save: Save, id: GearId): WhyNotBuy | null {
  const { soldBy, needs } = gearCalled(village, id)
  const takesRoom = id === 'small-printer' || id === 'large-printer'
  if (!takesRoom && (save.gear.includes(id) || save.canCarry >= (village.rules.carrying[id] ?? Number.POSITIVE_INFINITY)))
    return 'got-it'
  const reason = whyNotFrom(village, save, soldBy, needs, gearCosts(village, save, id))
  return reason === 'money' || reason === null ? (takesRoom ? whyNoRoom(village, save, id) : null) ?? reason : reason
}

const PRINTER_KINDS: Partial<Record<GearId, 'small' | 'large' | 'travelling'>> = {
  'small-printer': 'small',
  'large-printer': 'large',
  'travelling-printer': 'travelling',
}

export function buyGear(village: Village, save: Save, id: GearId): Save {
  if (whyNotGear(village, save, id))
    return save
  const { name } = gearCalled(village, id)
  const kind = PRINTER_KINDS[id]
  return bank({
    ...save,
    printers: kind ? [...save.printers, { id: `printer-${save.printers.length + 1}`, kind, isNew: true, job: null }] : save.printers,
    canCarry: Math.max(save.canCarry, village.rules.carrying[id] ?? 0),
    gear: id === 'small-printer' || save.gear.includes(id) ? save.gear : [...save.gear, id],
  }, { what: 'bought', name, count: 1, money: -gearCosts(village, save, id) })
}

/** Why you cannot move in, or null when you can. Only ever the next one up, and only once you can walk to it. */
export function whyNotPlace(village: Village, save: Save, id: PlaceId): WhyNotBuy | null {
  const { area, costs } = village.places.find(place => place.id === id)!
  const size = (place: PlaceId) => village.places.findIndex(candidate => candidate.id === place)
  if (bigEnough(village, save, id))
    return 'got-it'
  if (!canGo(save, area))
    return 'shut'
  if (size(id) > size(save.place) + 1)
    return 'not-next'
  return save.cash < costs ? 'money' : null
}

/** A bigger place to work. Your printers, and everything on the shelf by them, move in with you. */
export function buyPlace(village: Village, save: Save, id: PlaceId): Save {
  if (whyNotPlace(village, save, id))
    return save
  const { name, costs } = village.places.find(place => place.id === id)!
  return bank({ ...save, place: id }, { what: 'bought', name, count: 1, money: -costs })
}
