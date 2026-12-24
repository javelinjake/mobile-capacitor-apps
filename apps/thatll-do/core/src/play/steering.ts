import type { Field } from '../flock/types'

/** The furthest a drag counts, in screen pixels. Past it the middle of the drag is pulled along behind the finger. */
export const FURTHEST_DRAG = 46

/** A drag shorter than this is a thumb resting, not a direction. */
const RESTING = 3

/** How far ahead of the dog it is told to run, at full speed, before the field is scaled. */
const AHEAD = 36

interface Place { x: number, y: number }

/** Which way to run, and how hard: a length from 0 to 1. */
export type Push = Place

export const STANDING: Push = { x: 0, y: 0 }

/**
 * A finger that has moved on the screen. Gives the direction to run and the middle of the drag, which follows so that
 * turning round never needs a long swipe back.
 */
export function dragTo(middle: Place, finger: Place): { middle: Place, push: Push } {
  const dx = finger.x - middle.x
  const dy = finger.y - middle.y
  const away = Math.sqrt(dx * dx + dy * dy)
  if (away < RESTING)
    return { middle, push: STANDING }
  const reach = Math.min(away, FURTHEST_DRAG)
  const push = { x: dx / away * (reach / FURTHEST_DRAG), y: dy / away * (reach / FURTHEST_DRAG) }
  if (away <= FURTHEST_DRAG)
    return { middle, push }
  return { middle: { x: finger.x - dx / away * FURTHEST_DRAG, y: finger.y - dy / away * FURTHEST_DRAG }, push }
}

/** Keeps a direction from arrow keys or a stick no longer than 1, so running diagonally is not quicker. */
export function pushOf(x: number, y: number): Push {
  const length = Math.sqrt(x * x + y * y)
  return length > 1 ? { x: x / length, y: y / length } : { x, y }
}

/** Where the dog should make for, for a direction. Give it to `stepFlock`. */
export function wantFor(push: Push, dog: Place, field: Field): Place {
  const ahead = AHEAD * field.reach
  return { x: dog.x + push.x * ahead, y: dog.y + push.y * ahead }
}
