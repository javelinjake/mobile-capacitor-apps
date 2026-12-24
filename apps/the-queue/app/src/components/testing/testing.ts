import type { Save } from '@ld/the-queue-core'
import { FREE_UNTIL_PLACE, LAST_PLACE, reachTheFront } from '@ld/the-queue-core'
import { PLAYERS, playThrough } from '@ld/the-queue-core/players'

/** As if they'd played straight through to this place, with everything bought on the way there. */
export function atPlace(save: Save, place: number): Save {
  const { end } = playThrough(PLAYERS[0]!, 1, place)
  const paid = save.paid || place >= FREE_UNTIL_PLACE
  const there: Save = { ...save, step: 'playing', queue: { ...end, seen: save.queue.seen }, said: [], away: null, paid }
  return place === LAST_PLACE ? reachTheFront(there) : there
}

const LEAST = 1_000

export function withMoney(save: Save): Save {
  return { ...save, queue: { ...save.queue, money: Math.max(LEAST, save.queue.money * 100) } }
}
