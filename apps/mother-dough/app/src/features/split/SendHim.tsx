import type { Gift } from '@ld/mother-dough-core'
import { useEffect, useRef } from 'react'
import { Jar } from '@/components/art/Jar'
import { GiftLink } from '@/components/GiftLink'
import { Screen, ScreenActions, ScreenBody } from '@/components/Screen'
import { canSend, sendGift } from '@/lib/family/share-gift'
import { useHim } from '@/lib/save/game'

const Half = () => <Jar look="blue" level={0.4} mood="justFed" name="?" isLively className="popping-in h-56 short:h-40" />

/** He has been halved, and the half needs sending. The phone's share sheet opens by itself, and the link is here if it is closed. */
export function SendHim({ gift, onDone }: { gift: Gift, onDone: () => void }) {
  const { starter: { name } } = useHim()
  const hasOpened = useRef(false)

  useEffect(() => {
    if (hasOpened.current)
      return
    hasOpened.current = true
    if (canSend())
      void sendGift(gift.code, name)
  })

  return (
    <Screen onBack={onDone}>
      <ScreenBody className="items-center justify-center gap-3 text-center">
        <Half />
        <h1 className="mt-3 text-[2rem]">He’s packed and ready</h1>
        <p className="max-w-sm text-[1.0625rem] leading-snug">{`One person can open this link. The other half of ${name} is still in your jar.`}</p>
        <div className="mt-2 w-full text-left"><GiftLink gift={gift} name={name} /></div>
      </ScreenBody>
      <ScreenActions><button type="button" className="btn btn-plain" onClick={onDone}>Done</button></ScreenActions>
    </Screen>
  )
}

/** He went to a stranger, and there is nothing else to do. */
export function OnTheShelf({ onDone }: { onDone: () => void }) {
  const { starter: { name } } = useHim()
  return (
    <Screen onBack={onDone}>
      <ScreenBody isOnlyWords className="items-center justify-center gap-3 text-center">
        <Half />
        <h1 className="mt-3 text-[2rem]">He’s on the shelf</h1>
        <p className="max-w-sm text-[1.0625rem] leading-snug">{`The next person who needs one gets him. The other half of ${name} is still in your jar.`}</p>
      </ScreenBody>
      <ScreenActions><button type="button" className="btn btn-primary btn-main" onClick={onDone}>{`Back to ${name}`}</button></ScreenActions>
    </Screen>
  )
}
