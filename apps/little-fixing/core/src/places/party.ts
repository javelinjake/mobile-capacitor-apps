import type { Who } from '../rules/types'
import type { RoomId, Standing } from './types'

/**
 * Where everybody fetches up at the housewarming. It is a small house, so they are in all of it, and there is always a way
 * past them. Bex is where the scene has her, and what they each have to say goes with where they are.
 */
const at = (room: RoomId, x: number, y: number, facing: Standing['facing']) => ({ room, at: { x, y }, facing })

export const partyPlaces: Record<Exclude<Who, 'Bex'>, Standing & { room: RoomId }> = {
  // Round the kitchen table, and in everybody's way.
  'Len': at('kitchen', 6, 3, 'right'),
  'Mrs Lall': at('kitchen', 9, 3, 'left'),
  'Sunita': at('kitchen', 2, 1, 'up'),
  'Pat': at('kitchen', 3, 5, 'right'),
  'Fitz': at('kitchen', 1, 4, 'right'),
  'Arthur': at('kitchen', 9, 5, 'left'),
  'Dov': at('kitchen', 8, 4, 'up'),
  'Bea': at('kitchen', 1, 2, 'down'),
  'Cyril': at('kitchen', 9, 1, 'left'),
  // Upstairs, with the coats.
  'Marta': at('bedroom', 2, 1, 'left'),
  'Wren': at('bedroom', 8, 3, 'left'),
  'Dev': at('bedroom', 6, 4, 'right'),
  'Ines': at('bedroom', 3, 6, 'right'),
  'Mr Cole': at('bedroom', 1, 9, 'right'),
  'Ida': at('bedroom', 9, 7, 'left'),
  'Jory': at('bedroom', 7, 6, 'left'),
  // Seeing how the plug fits.
  'Mags': at('bathroom', 1, 2, 'up'),
  'Noor': at('bathroom', 0, 4, 'right'),
  'Kit': at('bathroom', 5, 3, 'left'),
  'Osk': at('bathroom', 7, 2, 'left'),
  // On the front path, on the way in or on the way out.
  'Olwen': at('garden', 11, 8, 'right'),
  'Tomasz': at('garden', 14, 8, 'left'),
  'Joyce': at('garden', 10, 9, 'right'),
  'Merrin': at('garden', 12, 8, 'up'),
  'Hilda': at('garden', 14, 10, 'left'),
  'Perpetua': at('garden', 10, 10, 'right'),
  'Morwenna': at('garden', 14, 9, 'left'),
  // Either side of the wardrobe, in case it needs it.
  'Stan': at('bedroom', 9, 4, 'left'),
  'Dot': at('bedroom', 2, 5, 'right'),
}

/** Their spots in a room, by name. */
export function partySpots(room: RoomId): Record<string, Standing> {
  return Object.fromEntries(Object.entries(partyPlaces).filter(([, place]) => place.room === room).map(([who, { at, facing }]) => [`party-${who}`, { at, facing }]))
}
