import type { Gift } from '@ld/mother-dough-core'
import { BottomSheet } from '@ld/mobile-ui'
import { sayWhen } from '@ld/mother-dough-core'
import { useState } from 'react'
import { GiftLink } from '@/components/GiftLink'
import { localTime, useTime } from '@/lib/clock'
import { useHim } from '@/lib/save/game'

/** A piece nobody has opened yet, so that a link sent to the wrong chat isn't lost. */
export function GiftSheet({ gift, onClose }: { gift: Gift | null, onClose: () => void }) {
  const { starter: { name } } = useHim()
  const now = useTime()
  const [last, setLast] = useState(gift)
  if (gift && gift !== last)
    setLast(gift)
  const shown = gift ?? last
  if (!shown)
    return null
  const isOnTheShelf = shown.shelfAt <= now

  return (
    <BottomSheet open={gift !== null} title={isOnTheShelf ? 'On the shelf' : 'Not opened yet'} onClose={onClose}>
      <div className="mx-auto flex max-w-md flex-col gap-3 pb-1">
        <p className="text-[1.0625rem] leading-snug">
          {isOnTheShelf
            ? 'He’s waiting for somebody who needs one. The link still works until then.'
            : `Send it again, or to somebody else. If nobody’s opened it by ${sayWhen(localTime(shown.shelfAt), localTime(now))}, he goes on the shelf for a stranger.`}
        </p>
        <GiftLink gift={shown} name={name} />
      </div>
    </BottomSheet>
  )
}
