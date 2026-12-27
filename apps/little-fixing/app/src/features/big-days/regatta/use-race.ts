import type { regattaGame } from '@ld/little-fixing-core'
import { regattaGame as game } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { useFrames } from '../use-frames'

/**
 * A heat, going by. Left to itself it takes as long as it takes. With things calm it is five pictures and nothing moves: you
 * go from one to the next when you have looked at it.
 */

/** After the last one is in. */
const LINGER = 0.9
/** Between one cheer and the next, or it is only a noise. */
const [CHEERS_APART, LAPS_APART] = [1.4, 1.9]
/** How quickly a shout goes away. */
const FADES = 1.7

export interface Racing {
  /** Seconds since the push, or null on the line. */
  now: number | null
  /** The newest thing there is to say about it. */
  moment: regattaGame.Moment | null
  /** They are all in. */
  isOver: boolean
  /** Seconds for the water, whether or not anybody is racing on it. */
  clock: number
  shout: number
  start: () => void
  cheer: () => void
  /** The next picture of it, for when nothing moves by itself. */
  onward: () => void
  skip: () => void
  /** Back to the line, for the next one. */
  again: () => void
}

export function useRace(heat: regattaGame.Heat, isCalm: boolean): Racing {
  const [now, setNow] = useState<number | null>(null)
  const [clock, setClock] = useState(0)
  const [shout, setShout] = useState(0)
  const last = useRef({ leader: null as regattaGame.Sailor | null, place: -1, cheered: 0, lapped: 0 })
  const moments = game.momentsOf(heat)
  const end = game.lastIn(heat) + LINGER
  const yours = heat.boats.find(({ who }) => who === 'you')!
  const isOver = now !== null && now >= end

  /** What there is to hear and to feel as it goes from one frame to the next: the lead changing hands, and you going by somebody. */
  function hear(from: number, to: number) {
    const order = game.orderAt(heat, to)
    const place = order.indexOf('you')
    const before = last.current
    if (to < yours.seconds && before.place >= 0 && place !== before.place)
      haptics.tick('light')
    if (order[0] !== before.leader && to - before.cheered > CHEERS_APART && to > 1) {
      sound.play('regatta-crowd')
      before.cheered = to
    }
    if (to - before.lapped > LAPS_APART) {
      sound.play('regatta-lap')
      before.lapped = to
    }
    if (from < heat.boats[0]!.seconds && to >= heat.boats[0]!.seconds)
      sound.play('regatta-bell')
    if (from < yours.seconds && to >= yours.seconds)
      haptics.tick('medium')
    last.current = { ...before, leader: order[0]!, place }
  }

  useFrames(!isCalm, (seconds) => {
    setClock(clock + seconds)
    if (shout > 0)
      setShout(Math.max(0, shout - seconds * FADES))
    if (now === null || isOver)
      return
    hear(now, now + seconds)
    setNow(Math.min(end, now + seconds))
  })

  return {
    now,
    moment: now === null ? null : moments.findLast(({ from }) => from <= now) ?? null,
    isOver,
    clock,
    shout,
    start() {
      last.current = { leader: null, place: -1, cheered: 0, lapped: 0 }
      setNow(0)
      sound.play('regatta-whistle')
      haptics.tick('medium')
    },
    cheer() {
      setShout(1)
      sound.play('regatta-shout')
      haptics.tick('light')
    },
    onward() {
      const next = moments.find(({ from }) => from > now!)?.from ?? end
      hear(now!, next)
      setNow(next)
    },
    skip: () => setNow(end),
    again: () => setNow(null),
  }
}
