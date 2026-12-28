import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Place, Sprite } from './types'
import { farPlaces, isFarMapUp, sentTo } from '@ld/little-fixing-core'
import { paintFarMap } from '../art/far-map'

/** Pat’s map, with the wool on it that is on it. The map of the room has it in `core/src/places/sending.ts`. */

/** A letter for each place in order: `1` for wool, and `0` for none. */
const wool = (save: Save) => farPlaces.map(({ id }) => sentTo(save, id).length > 0 ? '1' : '0').join('')

const farMap: Sprite = {
  name: 'far-map',
  x: 47,
  feet: 111,
  looks: which => paintFarMap(farPlaces.filter((_, index) => which[index] === '1').map(({ at }) => at)),
  now: ({ save }) => isFarMapUp(save) ? wool(save) : null,
}

/** The same places, with it in the post office. */
export function withFarMapSprite(places: Record<RoomId, Place>): Record<RoomId, Place> {
  const room = places['post-office']
  return { ...places, 'post-office': { ...room, sprites: [...room.sprites, farMap] } }
}
