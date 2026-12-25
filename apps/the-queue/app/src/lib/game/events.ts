import type { RumourId, Save } from '@ld/the-queue-core'

/** The things that happen in a queue that the game may count, if it's allowed to. None says anything about the player. */
export type GameEvent
  = | { name: 'place_reached', place: number, minutes: number }
    | { name: 'rumour_spread', rumour: RumourId | 'not yet' }
    | { name: 'paywall_seen' | 'unlock_bought', minutes: number }
    | { name: 'ending_reached', days: number }

const DAY = 24 * 60 * 60 * 1000

export const minutesPlayed = (save: Save) => Math.round(save.queue.played / 60)

/** What happened between one save and the next. */
export function eventsBetween(before: Save, after: Save, now: number): GameEvent[] {
  // A queue that has been started again hasn't gone anywhere.
  if (after.startedAt !== before.startedAt || after === before)
    return []
  const events: GameEvent[] = []
  const minutes = minutesPlayed(after)
  for (let place = before.queue.place + 1; place <= after.queue.place; place++)
    events.push({ name: 'place_reached', place, minutes })
  for (const rumour of after.queue.rumours.slice(before.queue.rumours.length))
    events.push({ name: 'rumour_spread', rumour })
  if (before.step === 'playing' && after.step === 'round')
    events.push({ name: 'ending_reached', days: Math.floor((now - after.startedAt) / DAY) })
  return events
}
