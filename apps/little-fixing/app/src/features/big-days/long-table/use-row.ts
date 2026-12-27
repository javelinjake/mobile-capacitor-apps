import type { Spring } from '../springs'
import { longTableGame } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { isStill, sprung, still } from '../springs'
import { useFrames } from '../use-frames'

/** What moves in the row: the tops as they settle, the jelly, the marble and the jug. All of it is only to look at. */

type Marble = longTableGame.Marble
const { isAtRest, letGo, rollOn, TICKS_A_SECOND, whereItStops } = longTableGame

/** Tables a second. It starts off as quick as Mags can push it, and is still going when it gets there. */
const [PUSHED, SLOWEST] = [3.6, 1.1]
/** How far a table drops, or a jug, for the jelly to go this many pixels over. */
const JOLT = 26
/** How long they are all on their feet. */
const CHEER = 2.4

interface Moving {
  tops: Spring[]
  jelly: Spring
  marble: Marble | null
  /** The table it last set off from, and whether it has stopped since. */
  setOff: number
  hasStopped: boolean
  gull: Spring
  /** Ticks it has not had yet: a frame is hardly ever a whole number of them. */
  owed: number
  jug: number
  cheering: number | null
}

export interface RowMoves {
  tops: number[]
  jelly: number
  marble: number | null
  /** Along the row, and how far off the head he is on, in pixels, while he hops from one to the next. */
  gull: { along: number, up: number }
  jug: number
  cheering: number | null
  /** Lets the marble go on a table. */
  roll: (from: number) => void
  /** Everything on the table feels it. */
  jolt: (by?: number) => void
}

/** How high he flaps to go one table along, and at the most. */
const [HOP, HIGHEST] = [16, 11]

/**
 * `tops` is where they are going, `gullTo` whose head he wants, and `pouredTo` where the jug is, once it has been sent off.
 * With things calm, all of it is there at once.
 */
export function useRow(tops: readonly number[], gullTo: number, pouredTo: number | null, isCalm: boolean, on: { marbleStopped: (from: number, at: number) => void, jugStopped: () => void }, isCheer: boolean): RowMoves {
  const [moving, setMoving] = useState<Moving>(() => ({ tops: tops.map(still), jelly: still(0), marble: null, setOff: 0, hasStopped: true, gull: still(gullTo), owed: 0, jug: 0, cheering: null }))
  const now = useRef(moving)
  const isSettled = moving.tops.every((top, index) => isStill(top, tops[index]!)) && isStill(moving.jelly, 0) && isStill(moving.gull, gullTo)
  const isRolling = moving.marble !== null && !isAtRest(tops, moving.marble)
  const isPouring = pouredTo !== null && moving.jug !== pouredTo
  const isUp = isCheer && !isPouring && pouredTo !== null && (moving.cheering ?? 0) < CHEER

  function show(next: Moving) {
    now.current = next
    setMoving(next)
  }

  useFrames(!isCalm && (!isSettled || isRolling || isPouring || isUp), (seconds) => {
    const before = now.current
    const next = { ...before, tops: before.tops.map((top, index) => sprung(top, tops[index]!, seconds)), jelly: sprung(before.jelly, 0, seconds), gull: sprung(before.gull, gullTo, seconds) }
    if (before.marble && !isAtRest(tops, before.marble)) {
      // It sets off by itself when what it is sitting on goes up, or what is beside it comes down.
      if (before.hasStopped)
        next.setOff = Math.round(before.marble.at)
      const ticks = before.owed + seconds * TICKS_A_SECOND
      next.owed = ticks % 1
      next.marble = rollOn(tops, before.marble, Math.floor(ticks))
      next.hasStopped = isAtRest(tops, next.marble)
      if (next.hasStopped)
        on.marbleStopped(next.setOff, next.marble.at)
    }
    if (pouredTo !== null && before.jug !== pouredTo) {
      const speed = Math.max(SLOWEST, PUSHED * (1 - before.jug / 9))
      next.jug = Math.min(pouredTo, before.jug + speed * seconds)
      if (next.jug === pouredTo) {
        next.jelly = { ...next.jelly, speed: JOLT }
        next.cheering = 0
        on.jugStopped()
      }
    }
    else if (before.cheering !== null) {
      next.cheering = before.cheering + seconds
    }
    show(next)
  })

  return {
    tops: isCalm ? [...tops] : moving.tops.map(({ at }) => at),
    jelly: isCalm ? 0 : moving.jelly.at,
    // With things calm nothing sees it roll, but it still never sits on a slope.
    marble: moving.marble && isCalm ? whereItStops(tops, Math.round(moving.marble.at)).at : moving.marble?.at ?? null,
    gull: isCalm ? { along: gullTo, up: 0 } : { along: moving.gull.at, up: Math.min(HIGHEST, Math.abs(gullTo - moving.gull.at) * HOP) },
    jug: isCalm ? pouredTo ?? 0 : moving.jug,
    cheering: isUp && !isCalm ? moving.cheering : null,
    roll(from) {
      const marble = isCalm ? whereItStops(tops, from) : letGo(from)
      show({ ...now.current, marble, setOff: from, hasStopped: isAtRest(tops, marble), owed: 0 })
      if (isAtRest(tops, marble))
        on.marbleStopped(from, marble.at)
    },
    jolt(by = JOLT) {
      if (!isCalm)
        show({ ...now.current, jelly: { ...now.current.jelly, speed: now.current.jelly.speed + by } })
    },
  }
}
