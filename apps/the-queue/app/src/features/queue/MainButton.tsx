import { tapWorth, writePeople } from '@ld/the-queue-core'
import { game, useGame, useQueue } from '@/lib/game/game'
import { haptics } from '@/lib/haptics'
import { useOpenPurchase } from '@/lib/use-open-purchase'

function say() {
  if (game.tap())
    haptics.tick('light')
}

/**
 * "Won't be long now". It counts from the moment it's touched, not when the finger lifts. The line along the bottom
 * fills up in the second before another one counts, and a tap before then waits for it. Waiting at the coast it's "Wave them on" instead, and opens the purchase.
 */
export function MainButton({ className = '' }: { className?: string }) {
  const openPurchase = useOpenPurchase()
  const isStopped = useGame(() => game.isStopped())
  const brings = useQueue(queue => Math.floor(tapWorth(queue)))
  const taps = useGame(view => view.now.taps)

  if (isStopped)
    return <button type="button" className={`btn btn-primary btn-main w-full ${className}`} onClick={openPurchase}>Wave them on</button>
  return (
    <button
      type="button"
      data-haptics="none"
      className={`btn btn-primary btn-main relative w-full touch-none overflow-hidden ${className}`}
      onPointerDown={say}
      // Keys and screen readers don't touch it, they click it.
      onClick={event => event.detail === 0 ? say() : undefined}
    >
      <span>“Won’t be long now”</span>
      <span>{`+${writePeople(brings)}`}</span>
      {taps > 0 ? <span key={taps} aria-hidden="true" className="refills absolute inset-x-0 bottom-0 h-1.5 origin-left bg-queue" /> : null}
    </button>
  )
}
