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
import { find, uses } from '../rules/items'
import { ownPrinters } from '../rules/printers'
import { isQuiet } from '../rules/printing'
import { partWords } from '../story/parts'
import { capital } from '../words'
import { jobState } from './job-state'
import { couldOrder, isOnTheStep, onItsWay, PARCEL_WAITING } from './ordering'

/** What stands between you and a print, and what to do about it: a bigger printer, more room, plastic, or waiting. */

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
export function allBusy(save: Save, isBig = false): Next | null {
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
export const PATS_SPARE: Next = { words: 'Pat has a spool going spare', to: counterOf('Pat') }

/** The next piece of something, with none left of what the ones already in it are made of. By now that is no secret. */
function moreOfTheSame(village: Village, save: Save, id: string): Next | null {
  const part = find(village, id)
  const isPartWay = save.asked.includes(id) && save.fitted[id] && save.fitted[id].pieces < (part.pieces ?? 1)
  if (!isPartWay || save.fitted[id]!.plastic !== part.plastic || save.spools[part.plastic] >= uses(part))
    return null
  return needsMore(village, save, part.plastic)
}

/** More of one plastic, where there is no question which. Null when there is no getting any just now. */
export function needsMore(village: Village, save: Save, plastic: PlasticId): Next | null {
  if (isOnTheStep(save, plastic))
    return PARCEL_WAITING
  const coming = onItsWay(save, plastic)
  if (coming)
    return coming
  const { soldBy } = village.plastics.find(({ id }) => id === plastic)!
  if (!whyNotSpool(village, save, plastic))
    return { words: `You need more ${plastic}. ${soldBy} sells it${orOrder(village, save, plastic)}`, to: counterOf(soldBy) }
  // Dov has none until his reel is mended, and the van has it all the same.
  return couldOrder(village, save, plastic) ? { words: `You need more ${plastic}. Order some from your notebook`, to: null } : null
}

/**
 * What you have been using and have none left of, with something in the notebook still to print, and none of it on its way.
 * It is only what your shelf looks like. Whether a job wants that one or another is for you to work out.
 */
export function ranOutOf(village: Village, save: Save): PlasticId[] {
  if (!save.asked.some(id => ['asked', 'measured'].includes(jobState(save, id))))
    return []
  const used = new Set(Object.values(save.fitted).map(({ plastic }) => plastic))
  return village.plastics.map(({ id }) => id).filter(id => used.has(id) && save.spools[id] < 1 && !isOnTheStep(save, id) && !onItsWay(save, id))
}

/** Where to get one of those, if you have the money for it. */
export function toTheCounter(village: Village, save: Save): Next | null {
  const plastic = ranOutOf(village, save).find(id => !whyNotSpool(village, save, id))
  if (!plastic)
    return null
  const { soldBy } = village.plastics.find(({ id }) => id === plastic)!
  return { words: `You’ve no ${plastic} left. ${soldBy} sells it`, to: counterOf(soldBy) }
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
