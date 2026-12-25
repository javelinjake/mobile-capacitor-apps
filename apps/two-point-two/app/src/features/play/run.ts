import type { Go, Look, StopOptions, Touch } from '@ld/two-point-two-core'
import type { OnTouch, Way } from './fingers'
import type { Noise } from './noises'
import { isOver, look, newStop, play } from '@ld/two-point-two-core'
import { COMING, LEAVING } from './drawing'
import { noisesBetween } from './noises'

export interface Moment {
  seen: Look
  /** From the car stopping, negative while it is still coming. */
  at: number
  overFor?: number
  noises: Noise[]
  /** The car has driven off, with or without all its wheels. */
  isFinished: boolean
}

/**
 * One stop, from “Box, box” to the car going: the rules, with the page's clock put to them. Touches come with their own
 * times and frames only look, so what a stop is worth is the same at 60 frames a second, at 120 and on a phone that
 * cannot manage either.
 */
export function createRun({ go, options, startsAt, onBegin }: { go: Go, options?: StopOptions, startsAt: number, onBegin: () => void }) {
  const stopsAt = startsAt + go.stopsAfter
  const ways: Way[] = []
  let stop = newStop(go, options)
  let hasBegun = false
  let overAt: number | undefined
  let before = look(stop, -go.stopsAfter)

  /** Once the car can be seen, or a pad has been touched, this go is the go. */
  function begin(): Noise[] {
    if (hasBegun)
      return []
    hasBegun = true
    onBegin()
    return [{ sound: 'arrive' }]
  }

  const touch: OnTouch = (pad: Touch['pad'], kind, time, way) => {
    if (overAt !== undefined)
      return
    begin()
    const swipes = stop.swipes.length
    stop = play(stop, { pad, kind, at: time - stopsAt })
    if (way && stop.swipes.length > swipes)
      ways[swipes] = way
  }

  return {
    touch,
    ways: ways as readonly Way[],
    hasBegun: () => hasBegun,
    isOver: () => overAt !== undefined,
    stop: () => stop,
    /** What there is to see at a moment. It changes nothing about the stop, except that once it is over it is over. */
    momentAt(time: number): Moment {
      const at = time - stopsAt
      const noises = at >= -COMING ? begin() : []
      const seen = look(stop, at)
      noises.push(...noisesBetween(before, seen))
      before = seen
      if (overAt === undefined && isOver(seen.stop)) {
        stop = seen.stop
        overAt = time
      }
      const overFor = overAt === undefined ? undefined : time - overAt
      return { seen, at, noises, isFinished: overFor !== undefined && overFor >= LEAVING, ...(overFor === undefined ? {} : { overFor }) }
    },
  }
}
