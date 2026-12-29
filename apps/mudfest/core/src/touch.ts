import type { Weekend } from './state'
import { MUD } from './config'
import { cellOf } from './mud'
import { squareOf } from './state'

export type Touched
  = | { kind: 'job', id: number }
    | { kind: 'stuck', id: number }
    | { kind: 'mud', amount: number }
    | null

/** Signs and stuck people are small on a phone, so a thumb this many squares away still counts. */
const REACH = { job: 1.5, stuck: 1.25 } as const

/**
 * What a tap on the field meant. A yellow sign wins, then somebody stuck, then whatever mud is there. `signsAbove` is how
 * far up the field a sign's picture stands from the job itself, as the camera sees it: a tap on either will do.
 */
export function whatIsAt(w: Weekend, x: number, y: number, signsAbove = 0): Touched {
  let job: { id: number } | null = null
  let near: number = REACH.job
  for (const one of w.jobs) {
    const far = Math.min(Math.hypot(one.x - x, one.y - y), Math.hypot(one.x - x, one.y - signsAbove - y))
    if (!one.sent && far < near) {
      near = far
      job = one
    }
  }
  if (job)
    return { kind: 'job', id: job.id }
  let stuck = -1
  near = REACH.stuck
  for (const person of w.people) {
    const far = person.stuck > 0 && !person.gone ? Math.hypot(person.x - x, person.y - 0.25 - y) : Infinity
    if (far < near) {
      near = far
      stuck = person.id
    }
  }
  if (stuck >= 0)
    return { kind: 'stuck', id: stuck }
  const amount = w.boards[squareOf(x, y)] ? 0 : Math.min(1, w.mud[cellOf(x, y)] ?? 0)
  return amount > MUD.splats ? { kind: 'mud', amount } : null
}
