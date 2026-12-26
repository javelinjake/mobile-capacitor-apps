import type { Room } from '../places/types'
import type { Save } from '../rules/types'
import { isThere } from '../places/looking'
import { rooms } from '../places/rooms'
import { PRIZES } from './numbers'

/**
 * Whether there is a notice board that takes cards, outside the post office. The one there now is only something to read,
 * so nobody on the pier gives you a card to pin to it. As soon as A does something with it, they do.
 */
export function isBoardUp(save: Save, street: Pick<Room, 'things'> = rooms.street): boolean {
  return street.things.some(thing => thing.id === 'noticeboard' && thing.use.kind !== 'look' && isThere(save, thing))
}

/** Somewhere to pin one more. */
export const hasRoomForACard = (save: Save): boolean => save.cards.length < PRIZES.mostCards
