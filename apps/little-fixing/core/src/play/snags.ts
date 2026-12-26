import type { Goal } from '../places/route'
import type { RoomId } from '../places/types'
import type { PlaceId, PlasticId, Save, Seller, Village } from '../rules/types'
import type { Next } from './guide'
import { clockWords } from '../clock'
import { pounds } from '../money'
import { inASentence } from '../places/names'
import { whereIs } from '../places/people'
import { rooms } from '../places/rooms'
import { gearCosts, hasOneSpare, whyNotGear, whyNotPlace, whyNotSpool } from '../rules/buying'
import { FULL_DAY } from '../rules/calendar'
import { ownPrinters } from '../rules/helpers'
import { find, findItem, salePlastic, uses } from '../rules/items'
import { isQuiet, orderStage, whyNotSale } from '../rules/printing'
import { partWords } from '../story/parts'
import { couldOrder, isOnTheStep, onItsWay, PARCEL_WAITING } from './ordering'

/** What stands between you and a print, and what to do about it: a bigger printer, more room, plastic, or waiting. */

const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`
const COUNTERS: Record<Seller, RoomId> = { Pat: 'post-office', Dov: 'chandlery' }
export const counterOf = (seller: Seller): Goal => ({ room: COUNTERS[seller], thing: 'counter' })
/** Behind the counter, and not up at the greenhouse with Fitz. The post office is open all the same. */
export const isPatIn = (village: Village, save: Save) => whereIs(village, save, 'Pat', COUNTERS.Pat)?.room === COUNTERS.Pat

/** Where a bigger place is for sale: its own shut door, or the chain across a bay. */
export function whereToBuy(place: PlaceId): Goal | null {
  for (const room of Object.values(rooms)) {
    const chain = room.things.find(({ use }) => use.kind === 'for-sale' && use.place === place)
    if (chain)
      return { room: room.id, thing: chain.id }
  }
  const outside: Partial<Record<PlaceId, Goal>> = { garage: { room: 'garden', door: 'garage' }, shop: { room: 'street', door: 'shop' } }
  return outside[place] ?? null
}

/** The next place up, with its price: to buy if you have the money, to save for if not, or nothing if you cannot get to it. */
export function nextPlace(village: Village, save: Save): Next | null {
  const next = village.places[village.places.findIndex(({ id }) => id === save.place) + 1]
  const reason = next ? whyNotPlace(village, save, next.id) : 'got-it'
  if (!next || (reason && reason !== 'money'))
    return null
  const name = inASentence(next.id === 'garage' ? 'The garage' : next.name)
  return reason ? { words: `Saving up for ${name}, ${pounds(next.costs)}`, to: null } : { words: `You could buy ${name} now, ${pounds(next.costs)}`, to: whereToBuy(next.id) }
}

/** Why a job you have measured cannot be printed this minute, as the thing to do instead. Null when it can. */
export function snag(village: Village, save: Save, id: string): Next | null {
  const part = find(village, id)
  if (part.big && !save.printers.some(({ kind }) => kind === 'large'))
    return needsLargePrinter(village, save, id)
  if (Math.max(...Object.values(save.spools)) < uses(part))
    return outOfPlastic(village, save)
  // What it needs is in a parcel you have not opened. That is no more of a hint than the parcel is.
  if (save.spools[part.plastic] < uses(part) && isOnTheStep(save, part.plastic))
    return PARCEL_WAITING
  const again = moreOfTheSame(village, save, id)
  if (again)
    return again
  const busy = allBusy(save, part.big)
  if (busy)
    return busy
  if (isQuiet(village, save))
    return { words: `Bed. Print ${partWords[id]!.carry} in the morning`, to: { room: 'bedroom', thing: 'bed' } }
  return null
}

/** When the first of the printers it would go on comes free, or null when one is. */
function allBusy(save: Save, isBig = false): Next | null {
  const fits = ownPrinters(save).filter(({ kind }) => !isBig || kind === 'large')
  if (fits.length === 0 || fits.some(({ job }) => !job))
    return null
  const left = Math.min(...fits.map(({ job }) => job!.left))
  return { words: `The next printer’s free at ${clockWords((save.minute + left) % FULL_DAY)}`, to: null }
}

/** Dov sells them, once his reel is mended and there is room for one. */
function needsLargePrinter(village: Village, save: Save, id: string): Next {
  const { thing } = partWords[id]!
  const reason = whyNotGear(village, save, 'large-printer')
  if (!reason)
    return { words: 'You could buy a large printer from Dov now', to: counterOf('Dov') }
  if (reason === 'money')
    return { words: `Saving up for a large printer, ${pounds(gearCosts(village, save, 'large-printer'))}`, to: null }
  return (reason === 'no-room' ? nextPlace(village, save) : null) ?? { words: `${capital(thing)} needs a large printer. Dov will know`, to: { who: 'Dov' } }
}

/** The other way of getting some, once you know about it and have the money for three. */
const orOrder = (village: Village, save: Save, plastic?: PlasticId) => couldOrder(village, save, plastic) ? ', or order some' : ''

/** For anybody who could not print a thing without it. */
const PATS_SPARE: Next = { words: 'Pat has a spool going spare', to: counterOf('Pat') }

/** The next piece of something, with none left of what the ones already in it are made of. By now that is no secret. */
function moreOfTheSame(village: Village, save: Save, id: string): Next | null {
  const part = find(village, id)
  const isPartWay = save.asked.includes(id) && save.fitted[id] && save.fitted[id].pieces < (part.pieces ?? 1)
  if (!isPartWay || save.fitted[id]!.plastic !== part.plastic || save.spools[part.plastic] >= uses(part))
    return null
  const coming = onItsWay(save, part.plastic)
  if (coming)
    return coming
  const { soldBy } = village.plastics.find(plastic => plastic.id === part.plastic)!
  if (!whyNotSpool(village, save, part.plastic))
    return { words: `You need more ${part.plastic}. ${soldBy} sells it${orOrder(village, save, part.plastic)}`, to: counterOf(soldBy) }
  // Dov has none until his reel is mended, and the van has it all the same.
  return couldOrder(village, save, part.plastic) ? { words: `You need more ${part.plastic}. Order some from your notebook`, to: null } : null
}

/**
 * Never which one: that is for you to work out. What you have already paid for comes first. With no money for any and none
 * going spare, there is still something else to print, so nothing here sends you anywhere.
 */
function outOfPlastic(village: Village, save: Save): Next {
  if (isOnTheStep(save))
    return PARCEL_WAITING
  if (hasOneSpare(village, save))
    return PATS_SPARE
  const coming = onItsWay(save)
  if (coming)
    return coming
  const spool = village.plastics.find(({ id }) => !whyNotSpool(village, save, id))
  if (spool)
    return { words: `You’re out of plastic. ${spool.soldBy} sells it${orOrder(village, save)}`, to: counterOf(spool.soldBy) }
  return { words: 'Saving up for more plastic', to: null }
}

/** What the orders in the book need next: printing, or the plastic to print them in, which everybody knows. */
export function ordersToPrint(village: Village, save: Save, workshop: (slot: number) => Goal): Next | null {
  const waiting = save.orders.filter(({ id }) => orderStage(save, id) === 'not-started')
  const lacking = new Set<PlasticId>()
  for (const { item } of waiting) {
    for (const [slot, { id }] of ownPrinters(save).entries()) {
      const reason = whyNotSale(village, save, id, item)
      if (!reason)
        return { words: `${waiting.length} ${waiting.length === 1 ? 'order' : 'orders'} to print`, to: workshop(slot) }
      if (reason === 'no-plastic')
        lacking.add(salePlastic(village, save, item))
    }
  }
  if ([...lacking].some(plastic => isOnTheStep(save, plastic)))
    return PARCEL_WAITING
  // Nothing to go out for when it is in the van already.
  const spool = village.plastics.find(({ id }) => lacking.has(id) && !onItsWay(save, id) && !whyNotSpool(village, save, id))
  if (spool)
    return { words: `You need more ${spool.id} for the orders`, to: counterOf(spool.soldBy) }
  return hasOneSpare(village, save) ? PATS_SPARE : null
}

/** Orders nobody has begun on, and nothing to do about them but wait: for a printer, for the van, or for the money. Null when there are none. */
export function ordersCanWait(village: Village, save: Save): Next | null {
  const items = save.orders.filter(({ id }) => orderStage(save, id) === 'not-started').map(({ item }) => findItem(village, item))
  if (items.length === 0)
    return null
  const busy = allBusy(save, items.every(({ big }) => big))
  if (busy)
    return busy
  const short = items.filter(item => save.spools[salePlastic(village, save, item.id)] < uses(item)).map(({ id }) => salePlastic(village, save, id))
  const coming = short.map(plastic => onItsWay(save, plastic)).find(next => next !== null)
  return coming ?? (short.length > 0 ? { words: 'Saving up for more plastic', to: null } : null)
}
