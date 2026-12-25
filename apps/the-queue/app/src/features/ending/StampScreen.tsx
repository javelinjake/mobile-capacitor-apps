import type { Ticket } from '@ld/the-queue-core'
import { ENDING } from '@ld/the-queue-core'
import { useState } from 'react'
import { TicketScreen } from '@/components/TicketScreen'
import { game } from '@/lib/game/game'
import { haptics } from '@/lib/haptics'
import { playStamp } from '@/lib/sounds/sounds'
import { useWait } from '@/lib/use-wait'

/** She doesn't comment on it. She stamps it, once, with the only big sound in the game. */
function Unstamped({ onStamp }: { onStamp: () => void }) {
  useWait(ENDING.stampAfter, onStamp)
  return null
}

export function StampScreen({ ticket, isStamped }: { ticket: Ticket, isStamped: boolean }) {
  // Opening the app again after the stamp, it's already there.
  const [wasStamped] = useState(isStamped)

  function stamp() {
    playStamp()
    haptics.tick('heavy')
    game.goOn('stamp', 'ticket')
  }

  return (
    <>
      {isStamped ? null : <Unstamped onStamp={stamp} />}
      <TicketScreen ticket={ticket} stamp={!isStamped ? 'none' : wasStamped ? 'down' : 'coming-down'} onJoin={() => game.goOn('ticket', 'credits')} />
    </>
  )
}
