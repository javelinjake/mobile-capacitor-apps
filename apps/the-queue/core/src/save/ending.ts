import type { Save } from './save'
import { LINES } from '../content/lines'
import { LAST_PLACE } from '../content/places'
import { ENDING } from '../numbers'
import { newQueue } from '../rules/queue'
import { newSave } from './save'

/** The last lines, said in order while the queue meets its own front. */
export const LAST_LINES = LINES[LAST_PLACE]!

/** The queue has gone all the way round: the counters stop, and the last lines start. */
export function reachTheFront(save: Save): Save {
  return save.step === 'playing' && save.queue.place === LAST_PLACE ? { ...save, step: 'round', said: [], away: null } : save
}

/** The next of the last five lines, then nothing. */
export function sayNextLast(save: Save): Save {
  if (save.step !== 'round')
    return save
  const next = save.said.length
  return next < LAST_LINES.length ? { ...save, said: [...save.said, next] } : { ...save, step: 'quiet' }
}

/** What the clerk writes down: one line, 40 letters at most, and nothing at all is fine. */
export function tidyWish(typed: string): string {
  return [...typed.replace(/\s+/g, ' ').trim()].slice(0, ENDING.mostLetters).join('').trim()
}

/** "That, please". She makes the ticket out. */
export function tellTheClerk(save: Save): Save {
  if (save.step !== 'clerk')
    return save
  const wanted = tidyWish(save.draft)
  const queue = { ...save.queue, wanted }
  return { ...save, step: 'stamp', queue, draft: '', ticket: { wanted, waited: queue.played, rumours: queue.rumours } }
}

/** On to a step of the ending, from the one before it and from nowhere else. Asking twice does nothing. */
export function goOn(save: Save, from: Save['step'], to: Save['step']): Save {
  return save.step === from ? { ...save, step: to, walked: to === 'credits' ? 0 : save.walked } : save
}

/** A new queue. The ticket, the purchase and the settings stay. */
export function startAgain(save: Save, now: number): Save {
  const { ticket, paid, offered, settings } = save
  return { ...newSave(now), step: 'playing', queue: newQueue(now), ticket, paid, offered, settings }
}
