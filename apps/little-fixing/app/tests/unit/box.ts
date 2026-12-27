import type { Box } from '@ld/little-fixing-core'
import { findItem, salePlastic, village } from '@ld/little-fixing-core'
import { newGame } from '@/game/store'

/** A box with these in it, at their own prices, in the plastic they come in. It came this morning, with the first of the notes. */
export function boxOf(id: string, items: string[], more: Partial<Box> = {}): Box {
  return { id, plastic: salePlastic(village, newGame(1).save, items[0]!), pieces: items.map(item => ({ item, price: findItem(village, item).sells, isDone: false })), day: 1, note: 0, ...more }
}
