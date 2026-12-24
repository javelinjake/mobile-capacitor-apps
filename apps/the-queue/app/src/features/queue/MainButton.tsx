import { tapWorth, writePeople } from '@ld/the-queue-core'
import { useNavigate } from 'react-router'
import { game, useGame, useQueue } from '@/lib/game/game'
import { haptics } from '@/lib/haptics'
import { UNLOCK } from '@/lib/places'

function say() {
  if (game.tap())
    haptics.tick('light')
}

/**
 * "Won't be long now". It counts from the moment it's touched, not when the finger lifts, and only a tap that counted
 * ticks. Waiting at the coast it's "Wave them on" instead, and opens the purchase.
 */
export function MainButton({ className = '' }: { className?: string }) {
  const navigate = useNavigate()
  const isStopped = useGame(() => game.isStopped())
  const brings = useQueue(queue => Math.floor(tapWorth(queue)))

  if (isStopped)
    return <button type="button" className={`btn btn-primary btn-main w-full ${className}`} onClick={() => void navigate(UNLOCK)}>Wave them on</button>
  return (
    <button
      type="button"
      data-haptics="none"
      className={`btn btn-primary btn-main w-full touch-none ${className}`}
      onPointerDown={say}
      // Keys and screen readers don't touch it, they click it.
      onClick={event => event.detail === 0 ? say() : undefined}
    >
      <span>“Won’t be long now”</span>
      {brings > 0 ? <span>{`+${writePeople(brings)}`}</span> : null}
    </button>
  )
}
