import type { feteGame } from '@ld/little-fixing-core'
import type { Flying } from '@/world/art/big-days/fete/hoopla'
import { feteGame as game } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { useFrames } from '../use-frames'

/** What moves at the hoopla: your hand, the flag, and a ring on its way. Where it comes down is settled before it goes. */

/** Seconds in the air, and seconds rattling down a peg. */
const [AIR, DROP] = [0.72, 0.26]
/** How high it goes, and how far off the mat it is as it gets to the top of a prize. */
const [ARC, OVER_IT] = [44, 17]
/** Your hand is back in the middle twice each time round. You can hear it. */
const BACK = game.swayEvery / 2

interface Throwing {
  from: feteGame.Sway & feteGame.Throw
  wind: number
  to: feteGame.Landed
  seconds: number
}

function flyingAt({ from, wind, to, seconds }: Throwing): Flying {
  const through = Math.min(1, seconds / AIR)
  const isOver = to.peg !== null
  const fallen = isOver ? Math.min(1, Math.max(0, seconds - AIR) / DROP) : 0
  return {
    // Straight at first, and then the wind has it.
    across: (from.left + from.across) * through + wind * through ** 2,
    along: to.along * through,
    up: ARC * Math.sin(Math.PI * through) + (isOver ? OVER_IT * through * (1 - fallen) : 0),
    tip: 0.35 + 0.35 * Math.sin(seconds * 26) * (1 - fallen),
  }
}

export interface Hand {
  /** Seconds since you got here, for the flag. */
  now: number
  sway: feteGame.Sway
  flying: Flying | null
  letGo: (aim: feteGame.Throw, wind: number, to: feteGame.Landed) => void
}

export function useThrowing({ isSteady, isCalm, isOver, onBack, onLanded }: { isSteady: boolean, isCalm: boolean, isOver: boolean, onBack: () => void, onLanded: (to: feteGame.Landed) => void }): Hand {
  const [now, setNow] = useState(0)
  const [throwing, setThrowing] = useState<Throwing | null>(null)
  const clock = useRef(0)
  const thrown = useRef<Throwing | null>(null)

  useFrames(!isCalm && (!isOver || throwing !== null), (seconds) => {
    const before = clock.current
    clock.current += seconds
    setNow(clock.current)
    if (thrown.current) {
      const next = { ...thrown.current, seconds: thrown.current.seconds + seconds }
      const isDown = next.seconds >= AIR + (next.to.peg === null ? 0 : DROP)
      thrown.current = isDown ? null : next
      setThrowing(thrown.current)
      if (isDown)
        onLanded(next.to)
    }
    else if (!isSteady && Math.floor(before / BACK) !== Math.floor(clock.current / BACK)) {
      onBack()
    }
  })

  const sway = isSteady ? game.STEADY : game.swayAt(now)
  return {
    now: isCalm ? 0 : now,
    sway,
    flying: throwing && flyingAt(throwing),
    letGo(aim, wind, to) {
      if (isCalm)
        return onLanded(to)
      thrown.current = { from: { ...aim, ...sway }, wind, to, seconds: 0 }
      setThrowing(thrown.current)
    },
  }
}
