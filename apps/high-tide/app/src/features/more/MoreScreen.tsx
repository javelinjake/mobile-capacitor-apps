import type { OfferedFrom } from '@/lib/places'
import { beachById, WAVES } from '@ld/high-tide-core'
import { useEffect } from 'react'
import { BeachPicture } from '@/components/beach/BeachPicture'
import { BackIcon, TickIcon } from '@/components/icons'
import { RestoreButton } from '@/components/RestoreButton'
import { RoundButton, Screen } from '@/components/Screen'
import { useSave } from '@/lib/save/game'
import { hasRealAds } from '@/lib/services/ads'
import { useOffer } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { useGoBack } from '@/lib/use-go-back'
import { usePurchase } from './use-purchase'

const REASONS = ['Two new groups: Night tides and River mouths', 'No ads between beaches, ever', 'Every past daily beach']
/** One of the ones for sale, as its second wave comes in. */
const PICTURED = beachById('moonrise')!
const MOMENT = WAVES.first + WAVES.apart + WAVES.push

/** What the buying button says, which depends on the store answering. */
function buyingWords(offer: ReturnType<typeof useOffer>): string {
  if (offer)
    return `Buy it for ${offer.price}`
  return offer === undefined ? 'Asking the shop' : 'The shop isn’t answering'
}

/** The one thing for sale. */
export function MoreScreen({ from }: { from: OfferedFrom }) {
  const goBack = useGoBack()
  const offer = useOffer()
  const { unlocked } = useSave()
  const { isBusy, buyIt } = usePurchase({
    onBought: () => {
      telemetry.track('buy_done', { from })
      goBack()
    },
  })

  useEffect(() => {
    telemetry.track('buy_seen', { from })
  }, [from])

  return (
    <Screen background="bg-cream text-ink" onBack={goBack}>
      <div className="relative -mb-7 h-[20.5rem] max-h-[38dvh] shrink-0 short:max-h-[27dvh]">
        <BeachPicture beach={PICTURED} steps={MOMENT} covered={28} className="absolute inset-0" />
        <div className="absolute left-3" style={{ top: 'calc(var(--safe-top) + 0.75rem)' }}><RoundButton label="Back" onPress={goBack}><BackIcon /></RoundButton></div>
      </div>
      <main className="relative flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-[1.75rem] bg-cream">
        <div className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col px-[1.125rem] pb-4 pt-6">
          <h1 className="text-3xl leading-[1.15]">Forty more beaches, no ads</h1>
          <ul className="mt-3 flex flex-col gap-3">
            {REASONS.map(reason => (
              <li key={reason} className="flex gap-3.5 text-[1.1875rem] leading-snug">
                <span className="text-sea-middle"><TickIcon /></span>
                {reason}
              </li>
            ))}
          </ul>
          <p className="mb-5 mt-4 text-[1.1875rem] font-bold leading-snug">Pay once. It’s yours on all your phones and tablets.</p>
          <div className="mt-auto flex flex-col items-center gap-1">
            {unlocked
              ? <button type="button" className="btn btn-primary w-full" onClick={goBack}>It’s yours already</button>
              : (
                  <>
                    <button type="button" className="btn btn-primary w-full" disabled={!offer || isBusy} onClick={() => offer && void buyIt(offer)}>{buyingWords(offer)}</button>
                    <button type="button" className="btn btn-link" onClick={goBack}>{hasRealAds() ? 'Carry on with ads' : 'Not now'}</button>
                    <RestoreButton />
                  </>
                )}
          </div>
        </div>
      </main>
    </Screen>
  )
}
