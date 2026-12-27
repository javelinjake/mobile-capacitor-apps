import type { RoomId } from '@ld/little-fixing-core'
import type { Moment, Sprite } from '../places/types'
import { haveBeenTo, isDressedFor } from '@ld/little-fixing-core'

/** What a big day puts out in each place it is in. */
export type Dressing = Partial<Record<RoomId, Sprite[]>>

type Paint = () => HTMLCanvasElement

/**
 * Something put out for a big day: there from the morning of it until midnight, and no other day. `before` is how it looks
 * until you have done your part, and `after` is for something that changes once you have. `feet` is where it touches the ground.
 */
export function onTheDay(day: string, name: string, x: number, feet: number, looks: { before: Paint, after?: Paint }, more: Partial<Sprite> = {}): Sprite {
  const { before, after = before } = looks
  return {
    name: `big-${day}-${name}`,
    x,
    feet,
    looks: { before, after },
    now: ({ save }: Moment) => isDressedFor(save, day) ? haveBeenTo(save, day) ? 'after' : 'before' : null,
    ...more,
  }
}
