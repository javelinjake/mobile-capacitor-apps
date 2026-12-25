import type { Save } from '@ld/little-fixing-core'
import type { Moment } from './types'
import { rooms } from '@ld/little-fixing-core'

/** Where the train is. It comes from the right, stands with its doors open, and goes back the way it came. */

/** Its left edge when it is standing, and when it is out of sight. */
const STANDING = 160
const AWAY = 720
/** Seconds to come in, and to go. */
const TAKES = 6
/** Seconds without a look at it that mean you have been somewhere else. An old phone can take a whole one to paint something new. */
const WAS_ELSEWHERE = 2.5

/** Whether something that comes and goes is here. The map knows when, so the timetable is only written down there. */
export const isAbout = (id: string, save: Save) => rooms.station.things.find(thing => thing.id === id)?.when?.(save) ?? false

/** Whether it is due here, and when that last changed. */
const run = { isIn: false, since: Number.NEGATIVE_INFINITY, last: Number.NEGATIVE_INFINITY }

/** Its left edge and its doors, or null when there isn't one. With things calm it is simply there, and then it isn't. */
export function trainAt({ save, now, isCalm }: Pick<Moment, 'save' | 'now' | 'isCalm'>): { x: number, isOpen: boolean } | null {
  const isIn = isAbout('train', save)
  // You have only just walked in, so whatever it was doing it has done.
  if (now < run.last || now - run.last > WAS_ELSEWHERE)
    Object.assign(run, { isIn, since: Number.NEGATIVE_INFINITY })
  // Turned round half way, it has only got half way to go back.
  if (isIn !== run.isIn)
    Object.assign(run, { isIn, since: now - Math.max(0, TAKES - (now - run.since)) })
  run.last = now
  const share = isCalm ? 1 : Math.min(1, (now - run.since) / TAKES)
  if (share === 1)
    return isIn ? { x: STANDING, isOpen: true } : null
  // Slow at the end coming in, and slow to start going out.
  const far = isIn ? 1 - share : share
  return { x: Math.round(STANDING + (AWAY - STANDING) * far ** 2), isOpen: false }
}

/** Once the first one has pulled up. Until then there is rust on the rails, and nobody has got off with a suitcase. */
export function hasCome(moment: Moment): boolean {
  const { fitted, seen } = moment.save
  return fitted['ticket-machine-gear'] !== undefined && (seen.includes('first-train') || trainAt(moment)?.isOpen === true)
}
