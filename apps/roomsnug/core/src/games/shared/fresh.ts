import type { Rng } from '@ld/utils/random/rng'
import type { Room } from '../../types'

/**
 * Deals `count` ids from a deck at random, leaving out any the room has already been dealt from it, and records them
 * on the room. When the deck runs short, what is left of it is dealt first and the deck starts again for the rest, so
 * a game never stops for want of content. With fewer ids than `count` in the whole deck, ids repeat.
 */
export function drawFresh(room: Room, deck: string, ids: readonly string[], count: number, rng: Rng): { ids: string[], room: Room } {
  if (ids.length === 0)
    return { ids: [], room }
  const before = room.used[deck] ?? []
  const used = new Set(before)
  const dealt = rng.shuffle(ids.filter(id => !used.has(id))).slice(0, count)
  if (dealt.length === count)
    return { ids: dealt, room: { ...room, used: { ...room.used, [deck]: [...before, ...dealt] } } }
  // The deck has run out: start it again, avoiding what this deal already has.
  const refill = rng.shuffle(ids.filter(id => !dealt.includes(id))).slice(0, count - dealt.length)
  dealt.push(...refill)
  while (dealt.length < count)
    dealt.push(...rng.shuffle(ids).slice(0, count - dealt.length))
  return { ids: dealt, room: { ...room, used: { ...room.used, [deck]: refill } } }
}
