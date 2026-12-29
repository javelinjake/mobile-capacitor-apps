import type { Offer } from '@ld/native/unlock'
import { UPGRADES } from '@ld/the-queue-core'
import { useToast } from '@ld/ui'
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { CloseIcon, TickIcon } from '@/components/icons'
import { RestoreButton } from '@/components/RestoreButton'
import { RoundButton, Screen, ScreenBody } from '@/components/Screen'
import { useGame, useQueue } from '@/lib/game/game'
import { HOME } from '@/lib/places'
import { buy, checkWhatIsOwned, useOffer } from '@/lib/services/shop'
import { useGoBack } from '@/lib/use-go-back'
import { PeopleOnTheWay } from './PeopleOnTheWay'

const SAYS = {
  bought: 'Thank you. The rest is open.',
  pending: 'Somebody else has to say yes to that first. The rest will open by itself when they do.',
  failed: 'That didn’t go through. Try again, or press Restore purchase if you’ve already paid.',
}

/** The price is the store's own, in their money. It's asked for each time this is drawn afresh. */
function BuyButton({ onBuy, onTryAgain, isBusy }: { onBuy: (offer: Offer) => void, onTryAgain: () => void, isBusy: boolean }) {
  const offer = useOffer()
  return (
    <>
      {offer === null
        ? <button type="button" className="btn btn-primary btn-main w-full" onClick={onTryAgain}>Try again</button>
        : <button type="button" className="btn btn-primary btn-main w-full" disabled={!offer || isBusy} onClick={() => offer && onBuy(offer)}>{offer ? `${offer.price}, once` : 'Asking the store'}</button>}
      <p className="pt-3 text-center text-[0.9375rem] font-medium leading-[1.35]">
        {offer === null ? 'Couldn’t reach the store. Try again when you’ve got signal.' : 'One payment. No subscription.'}
      </p>
    </>
  )
}

/** You've come this far: the one purchase. Nobody who has paid ever sees it. */
export function UnlockScreen() {
  const goBack = useGoBack()
  const toast = useToast()
  const isPaid = useGame(view => view.save.paid)
  const upgradesLeft = useQueue(queue => UPGRADES.length - queue.bought.length)
  const [isBusy, setBusy] = useState(false)
  const [tries, setTries] = useState(0)

  // They may have paid already, on a phone they had before.
  useEffect(() => void checkWhatIsOwned(), [])

  if (isPaid)
    return <Navigate to={HOME} replace />

  async function buyIt(offer: Offer) {
    setBusy(true)
    const outcome = await buy(offer)
    setBusy(false)
    if (outcome !== 'cancelled')
      toast.push(SAYS[outcome], outcome === 'failed' ? 'error' : undefined)
  }

  return (
    <Screen onBack={goBack}>
      <ScreenBody className="pb-2.5!">
        <div className="relative -mx-5 max-h-75 min-h-36 shrink grow basis-75 short:-mb-9"><PeopleOnTheWay /></div>
        <h1 className="pt-5.5 text-[2rem] font-black leading-[1.05]">You’ve come this far</h1>
        <p className="pt-2.5 text-lg font-medium leading-[1.4]">Everything up to the coast was free. The rest goes over the sea, and there’s something behind the door.</p>
        <ul className="flex shrink-0 flex-col gap-2.75 pt-[clamp(1rem,7dvh,3.6875rem)] short:pt-4 text-lg font-semibold leading-[1.25]">
          {['The rest of the queue, and the ending', `Another ${upgradesLeft} upgrades`, 'No ads, no extra purchases'].map(line => (
            <li key={line} className="flex items-center gap-3">
              <TickIcon />
              {line}
            </li>
          ))}
        </ul>
        <div className="mt-auto shrink-0 pt-4">
          <BuyButton key={tries} isBusy={isBusy} onBuy={offer => void buyIt(offer)} onTryAgain={() => setTries(tries + 1)} />
          <RestoreButton className="btn btn-ghost min-h-11 w-full text-base font-bold underline" />
        </div>
      </ScreenBody>
      <RoundButton label="Close" onPress={goBack} className="absolute! right-4.5 top-[calc(var(--safe-top)+1.125rem)] z-10"><CloseIcon /></RoundButton>
    </Screen>
  )
}
