import type { Flight } from './flights'
import { takesFor } from './flights'

/** Everything on the mat that is moving, or lit up for a moment. None of it is in the save, and nothing waits for it. */

/** Milliseconds something held rocks for, and how long whatever has to come off first is lit. */
export const CREAKS = 260
export const WINKS = 1500

export interface Moment { ids: readonly string[], since: number }
export interface Dragged { id: string, x: number, y: number }

export interface Going extends Flight {
  /** How far from its place your finger had taken it, in pixels of the picture. */
  from: { x: number, y: number }
}

export interface Moving {
  now: number
  flights: readonly Going[]
  creaking: Moment | null
  winking: Moment | null
  dragged: Dragged | null
}

/** `isCalm` is asked every time: with steady lights nothing rolls, rocks or pops. What to take off first is still lit, and does not blink. */
export function createMotion(isCalm: () => boolean, clock: () => number = () => performance.now()) {
  let flights: Going[] = []
  let creaking: Moment | null = null
  let winking: Moment | null = null
  let dragged: Dragged | null = null
  const listeners = new Set<() => void>()
  const changed = () => listeners.forEach(listener => listener())

  return {
    fly(ids: readonly string[], about: Pick<Flight, 'kind' | 'isOff'>) {
      const from = dragged && ids.includes(dragged.id) ? { x: dragged.x, y: dragged.y } : { x: 0, y: 0 }
      dragged = null
      winking = null
      if (!isCalm())
        flights = [...flights.filter(({ id }) => !ids.includes(id)), ...ids.map(id => ({ ...about, id, from, startedAt: clock() }))]
      changed()
    },
    /** It will not come. It rocks, and what to take off first is lit. */
    hold(id: string, first: readonly string[]) {
      creaking = isCalm() ? null : { ids: [id], since: clock() }
      winking = { ids: first, since: clock() }
      dragged = null
      changed()
    },
    drag(to: Dragged | null) {
      dragged = isCalm() ? null : to
      changed()
    },
    /** What to draw, and whether there will be anything new to draw a moment from now. */
    look(): Moving & { isBusy: boolean } {
      const now = clock()
      flights = flights.filter(flight => now - flight.startedAt < takesFor(flight))
      creaking = creaking && now - creaking.since < CREAKS ? creaking : null
      winking = winking && now - winking.since < WINKS ? winking : null
      return { now, flights, creaking, winking, dragged, isBusy: flights.length > 0 || creaking !== null || winking !== null }
    },
    onChange(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type Motion = ReturnType<typeof createMotion>
