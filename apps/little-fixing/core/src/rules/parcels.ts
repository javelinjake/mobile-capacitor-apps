import type { Save, Village } from './types'
import { payFor } from './boxes'
import { NOD_OFF } from './calendar'
import { passTime } from './day'
import { packsItself } from './helpers'

/** Getting a box from the shelf to Pat's counter, when nobody else is doing it for you. A box of things is one parcel. */

/**
 * Tapes up finished boxes and picks up the parcels, oldest first, as many as you can carry. A few village minutes each pass
 * in here, unless Marta or the belt does it. It never keeps you up past 1am, so this is never the thing that
 * turns a day into the next.
 */
export function boxUp(village: Village, save: Save): Save {
  const parcels = save.shelf.filter(print => print.for !== undefined).slice(0, Math.max(0, save.canCarry - save.carrying.length))
  if (parcels.length === 0)
    return save
  const after = { ...save, shelf: save.shelf.filter(print => !parcels.includes(print)), carrying: [...save.carrying, ...parcels] }
  const minutes = packsItself(village, save) ? 0 : parcels.length * village.rules.boxes.boxingTakes
  return passTime(village, after, Math.min(minutes, NOD_OFF - 1 - save.minute))
}

/** At Pat's counter: every parcel you are carrying is paid for, and its box is out of the book. */
export function postParcels(save: Save): Save {
  const parcels = save.carrying.filter(print => print.for !== undefined)
  if (parcels.length === 0)
    return save
  return payFor({ ...save, carrying: save.carrying.filter(print => !parcels.includes(print)) }, parcels.map(print => print.for!))
}
