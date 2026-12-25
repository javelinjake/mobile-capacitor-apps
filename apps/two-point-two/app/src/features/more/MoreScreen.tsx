import { useNavigate } from 'react-router'
import { PitScene } from '@/components/car/Car'
import { CloseIcon, TickIcon } from '@/components/icons'
import { RestoreButton } from '@/components/RestoreButton'
import { Actions, RoundButton, Screen } from '@/components/Screen'
import { useSave } from '@/lib/save/game'
import { useOffer } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { usePurchase } from './use-purchase'

const REASONS = ['No ads, for good', 'A van, a tractor, a tuk-tuk and a hearse', 'Every daily stop you’ve missed']

/** What the buying button says, which depends on the store answering. The price is always the store's own words. */
function buyingWords(offer: ReturnType<typeof useOffer>): string {
  if (offer)
    return `${offer.price}, once`
  return offer === undefined ? 'Asking the shop' : 'The shop isn’t answering'
}

/** The one thing for sale. `next` is where to go once it has been bought, instead of back. */
export function MoreScreen({ onBack, next }: { onBack: () => void, next?: string }) {
  const navigate = useNavigate()
  const offer = useOffer()
  const { unlocked, car, times } = useSave()
  const { isBusy, buyIt } = usePurchase({
    onBought() {
      telemetry.track('ads_removed', { goes: times.three.goes + times.one.goes })
      if (next)
        void navigate(next, { replace: true })
      else
        onBack()
    },
  })

  return (
    <Screen onBack={onBack}>
      <div className="relative min-h-[7rem] flex-1 overflow-hidden">
        <PitScene car={car} label="The car in its box, all four wheels on" />
        <div className="absolute right-5" style={{ top: 'calc(var(--safe-top) + 1.125rem)' }}><RoundButton label="Close" onPress={onBack}><CloseIcon /></RoundButton></div>
      </div>
      <main className="relative flex shrink-0 flex-col gap-2.5 bg-pit px-5 pt-5">
        <h1 className="text-[2rem] leading-tight">Clear the pit lane</h1>
        <p className="text-lg leading-snug">No adverts between practice goes, and four more cars to work on.</p>
        <ul className="my-4 flex flex-col gap-3 short:my-1.5 short:gap-1.5">
          {REASONS.map(reason => (
            <li key={reason} className="flex items-center gap-3 text-lg font-semibold leading-tight">
              <TickIcon />
              {reason}
            </li>
          ))}
        </ul>
      </main>
      <Actions className="items-center bg-pit">
        {unlocked
          ? <button type="button" className="btn btn-primary w-full" onClick={onBack}>It’s yours already</button>
          : (
              <>
                <button type="button" className="btn btn-primary w-full" disabled={!offer || isBusy} onClick={() => offer && void buyIt(offer)}>{buyingWords(offer)}</button>
                <div className="flex flex-col items-center">
                  <p className="text-[0.9375rem]">One payment. No subscription.</p>
                  <RestoreButton />
                </div>
              </>
            )}
      </Actions>
    </Screen>
  )
}
