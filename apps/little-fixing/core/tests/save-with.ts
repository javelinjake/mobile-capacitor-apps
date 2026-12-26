import type { Box, PlasticId, Save } from '../src/rules/types'
import { find, findItem, salePlastic } from '../src/rules/items'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'

/** A normal first morning, with only what a test cares about changed. */
export function saveWith(changes: Partial<Save> = {}): Save {
  return { ...newSave(1), ...changes }
}

/** Every one of these fitted in the right plastic, long ago. */
export function fitted(...parts: string[]): Save['fitted'] {
  return Object.fromEntries(parts.map(id => [id, { day: 1, plastic: find(village, id).plastic, pieces: find(village, id).pieces ?? 1 }]))
}

export const everywhere = village.areas.map(area => area.id)
/** Enough of everything for anything. */
export const plenty: Record<PlasticId, number> = { PLA: 99, PETG: 99, TPU: 99, ASA: 99, Nylon: 99 }

/** This many small printers, all idle. */
export function printers(count: number): Save['printers'] {
  return Array.from({ length: count }, (_, index) => ({ id: `printer-${index + 1}`, kind: 'small', job: null }))
}

/** A box with these in it, at their own prices, in the plastic they come in. It came this morning, with the first of the notes. */
export function boxOf(id: string, items: string[], more: Partial<Box> = {}): Box {
  return { id, plastic: salePlastic(village, newSave(1), items[0]!), pieces: items.map(item => ({ item, price: findItem(village, item).sells, isDone: false })), day: 1, note: 0, ...more }
}
