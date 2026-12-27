import type { marrowGame as game } from '@ld/little-fixing-core'
import { useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { useFrames } from '../use-frames'

/** Seconds to shut them on a marrow, which gives a little, and to look at what they say before going on to the next. */
const [SHUTTING, LOOKING] = [0.32, 0.26]

export interface Callipers {
  /** Where they are, and how far shut, from 0 to 1. Null when they are in your pocket. */
  on: { measure: game.Measure, shut: number } | null
  isBusy: boolean
  /** Goes through these, one after another. */
  start: (measures: readonly game.Measure[]) => void
  putAway: () => void
}

/** Your callipers, going round a marrow: they shut, they click, and they go on to the next number. With things calm they have been already. */
export function useCallipers(isCalm: boolean, read: (measure: game.Measure, isLast: boolean) => void): Callipers {
  const [now, setNow] = useState<{ todo: readonly game.Measure[], seconds: number } | null>(null)
  const [measure, ...after] = now?.todo ?? []
  const isShut = now !== null && now.seconds >= SHUTTING
  const isBusy = now !== null && !(isShut && after.length === 0)

  function click(of: game.Measure, isLast: boolean) {
    haptics.tick('medium')
    sound.play('marrow-click')
    read(of, isLast)
  }

  useFrames(isBusy, (passed) => {
    if (!now || !measure)
      return
    const seconds = now.seconds + passed
    if (seconds >= SHUTTING && !isShut)
      click(measure, after.length === 0)
    const isDone = seconds >= SHUTTING + LOOKING && after.length > 0
    if (isDone)
      sound.play('marrow-slide')
    setNow(isDone ? { todo: after, seconds: 0 } : { ...now, seconds })
  })

  function start(measures: readonly game.Measure[]) {
    const last = measures.at(-1)
    if (!last)
      return
    if (!isCalm) {
      sound.play('marrow-slide')
      return setNow({ todo: measures, seconds: 0 })
    }
    for (const one of measures)
      read(one, one === last)
    haptics.tick('medium')
    sound.play('marrow-click')
    setNow({ todo: [last], seconds: SHUTTING })
  }

  return {
    on: measure ? { measure, shut: Math.min(1, now!.seconds / SHUTTING) } : null,
    isBusy,
    start,
    putAway: () => setNow(null),
  }
}
