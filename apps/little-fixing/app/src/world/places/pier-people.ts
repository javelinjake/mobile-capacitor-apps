import type { Save } from '@ld/little-fixing-core'
import type { Look } from '../art/people'
import type { Sprite } from './types'
import { isThere, rooms } from '@ld/little-fixing-core'
import { paintVisitor } from '../art/people'

/** Whoever has come to the pier because something on it works again. The map says where they are, and when. */

const thingIn = (room: 'pier' | 'arcade', id: string) => rooms[room].things.find(thing => thing.id === id)!

/** Whether the map has somebody, or something, there now. */
export function isAbout(room: 'pier' | 'arcade', id: string) {
  const thing = thingIn(room, id)
  return (save: Save) => isThere(save, thing)
}

/** Standing on the tile the map gives them, blinking now and then: visitors 0 to 5. */
export function visitor(room: 'pier' | 'arcade', id: string, index: number, facing: Look = 'down'): Sprite {
  const { at: [tile] } = thingIn(room, id)
  const isHere = isAbout(room, id)
  return {
    name: id,
    x: tile!.x * 16 + 1,
    feet: tile!.y * 16 + 16,
    looks: { stand: () => paintVisitor(index)[facing].stand, blink: () => paintVisitor(index)[facing].blink },
    now: ({ save, now, isCalm }) => !isHere(save) ? null : !isCalm && (now + index * 1.3) % 4.3 < 0.15 ? 'blink' : 'stand',
  }
}
