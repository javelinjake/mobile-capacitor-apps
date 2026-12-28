import type { Room } from '../places/types'
import type { Save } from '../rules/types'
import { isThere } from '../places/looking'
import { rooms } from '../places/rooms'

export { hasRoomForACard } from '../rules/notice-board'

/**
 * Whether there is a notice board that takes cards, on the high street. For the first two mornings it is only something
 * to read, so nobody on the pier gives you a card to pin to it.
 */
export function isBoardUp(save: Save, street: Pick<Room, 'things'> = rooms.street): boolean {
  return street.things.some(thing => thing.id === 'noticeboard' && thing.use.kind !== 'look' && isThere(save, thing))
}
