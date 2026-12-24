import type { Flick, Game, Hit, Point, Weight } from '@ld/treble-top-core'
import { usePrefersReducedMotion } from '@ld/react-utils'
import { howItFelt, throwInto, whereItLands } from '@ld/treble-top-core'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

/** How long a dart is in the air. The same as `throw` in assets/moving.css. */
const IN_THE_AIR_MS = 210

export interface Thrown {
  /** The game once it has landed. */
  game: Game
  hit: Hit
  weight: Weight
}

interface Throws {
  /** In the air: its score is already settled, but nobody has been told. */
  flying: Thrown | null
  /** The last to land since the screen opened. */
  landed: Thrown | null
  throwDart: (aim: Point, flick: Flick) => void
}

/**
 * Throws darts in a match. Where one lands is worked out as it leaves the hand, and it is written down as it lands, or
 * straight away if the screen is left while it is in the air.
 */
export function useThrows({ game, onLand }: { game: Game, onLand: (thrown: Thrown, isSeen: boolean) => void }): Throws {
  const isCalm = usePrefersReducedMotion()
  const [flying, setFlying] = useState<Thrown | null>(null)
  const [landed, setLanded] = useState<Thrown | null>(null)
  const inTheAir = useRef<{ thrown: Thrown, timer: ReturnType<typeof setTimeout> } | null>(null)

  function land(thrown: Thrown) {
    inTheAir.current = null
    setFlying(null)
    setLanded(thrown)
    onLand(thrown, true)
  }

  const landUnseen = useEffectEvent((thrown: Thrown) => onLand(thrown, false))
  useEffect(() => () => {
    if (!inTheAir.current)
      return
    clearTimeout(inTheAir.current.timer)
    landUnseen(inTheAir.current.thrown)
    inTheAir.current = null
  }, [])

  return {
    flying,
    landed,
    throwDart(aim, flick) {
      if (inTheAir.current)
        return
      const result = throwInto(game, whereItLands(game.run, game.match, aim, flick, Math.random))
      if (!result)
        return
      const thrown = { ...result, weight: howItFelt(flick) }
      setFlying(thrown)
      inTheAir.current = { thrown, timer: setTimeout(() => land(thrown), isCalm ? 0 : IN_THE_AIR_MS) }
    },
  }
}
