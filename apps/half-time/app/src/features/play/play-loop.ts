import type { Day, Evening, Gusts, Wants } from '@ld/half-time-core'
import { createFixedStep } from '@ld/game'
import { ask, gustsFrom, isOver, madeNow, moveOn, NUMBERS, windAt } from '@ld/half-time-core'

/** However long the screen was away, no more than this many steps are played for one frame. */
const MOST_STEPS_A_FRAME = 5

export interface PlayLoop {
  getEvening: () => Evening
  /** Everything being made at this moment, in GW. */
  getMaking: () => number
  /** How hard it is blowing, in GW. */
  getWind: () => number
  subscribe: (listener: () => void) => () => void
  ask: (change: Partial<Wants>) => void
  /** Real time has gone by. Plays as many tenths of a second as fit in it, so every phone plays at the same speed. */
  pass: (milliseconds: number) => void
  isOver: () => boolean
}

/** One go at a day, moved on by the clock and changed by the player. Knows nothing about screens. */
export function createPlayLoop(day: Day, start: Evening): PlayLoop {
  const gusts: Gusts = gustsFrom(start.seed)
  const steps = createFixedStep(NUMBERS.STEP * 1000, MOST_STEPS_A_FRAME)
  const listeners = new Set<() => void>()
  let evening = start

  function show(next: Evening) {
    if (next === evening)
      return
    evening = next
    for (const listener of listeners)
      listener()
  }

  return {
    getEvening: () => evening,
    getMaking: () => madeNow(day, evening.grid, gusts),
    getWind: () => windAt(day, evening.grid.second, gusts),
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    ask: change => show(ask(evening, change)),
    pass(milliseconds) {
      let next = evening
      steps.advance(milliseconds, () => {
        next = moveOn(day, next, gusts)
      })
      show(next)
    },
    isOver: () => isOver(day, evening),
  }
}
