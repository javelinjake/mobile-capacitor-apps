import type { OfferedFrom } from '@/lib/places'
import { ARCHIVE_SIZE } from '@ld/not-next-to-keith-core'
import { useEffect } from 'react'
import { CloseIcon, TickIcon } from '@/components/icons'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen } from '@/components/Screen'
import { useSave } from '@/lib/save/game'
import { useOffer } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { useGoBack } from '@/lib/use-go-back'
import { KeithStays } from './KeithStays'
import { usePurchase } from './use-purchase'

const REASONS = [
  { title: 'No ads, ever', detail: 'Not between weddings, not for hints' },
  { title: `All ${ARCHIVE_SIZE} archive weddings`, detail: 'And every daily you missed' },
  { title: 'Hints whenever you like', detail: 'Nan’s glad to help' },
]

function Reason({ title, detail }: { title: string, detail: string }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral text-secondary"><TickIcon size={18} /></span>
      <span>
        <span className="block text-[1.1875rem] font-extrabold leading-tight">{title}</span>
        <span className="block text-base leading-snug text-ink">{detail}</span>
      </span>
    </li>
  )
}

/** What the buying button says, which depends on the store answering. */
function buyingWords(offer: ReturnType<typeof useOffer>): string {
  if (offer)
    return `${offer.price}, just the once`
  return offer === undefined ? 'Asking the shop' : 'The shop isn’t answering'
}

/** The one thing for sale. */
export function NoAdsScreen({ from }: { from: OfferedFrom }) {
  const goBack = useGoBack()
  const offer = useOffer()
  const { noAds } = useSave()
  const { isBusy, buyIt } = usePurchase({
    onBought: () => {
      telemetry.track('remove_ads_bought', { from })
      goBack()
    },
  })

  useEffect(() => telemetry.track('remove_ads_seen', { from }), [from])

  return (
    <Screen onBack={goBack}>
      <div className="relative shrink-0" style={{ paddingTop: 'var(--safe-top)' }}>
        <KeithStays />
        <button type="button" className="btn btn-ghost btn-square absolute right-3 h-12 w-12 p-0 text-tablecloth" style={{ top: 'calc(var(--safe-top) + 0.5rem)' }} aria-label="Close" onClick={goBack}><CloseIcon /></button>
      </div>
      <main className="mt-3 flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-[1.75rem] bg-base-100 px-[1.125rem] pb-5 pt-6 text-base-content short:pb-3 short:pt-3">
        <h1 className="ld-display text-center text-[2.0625rem] leading-[1.08]">
          Keith stays.
          <br />
          The ads don’t.
        </h1>
        <ul className="mx-1.5 mb-5 mt-4 flex flex-col gap-3.5 short:mb-3 short:mt-2.5 short:gap-2">
          {REASONS.map(reason => <Reason key={reason.title} {...reason} />)}
        </ul>
        <div className="mt-auto flex flex-col gap-2.5">
          {noAds
            ? <button type="button" className="btn btn-primary btn-main" onClick={goBack}>It’s yours already</button>
            : (
                <>
                  <button type="button" className="btn btn-primary btn-main" disabled={!offer || isBusy} onClick={() => offer && void buyIt(offer)}>{buyingWords(offer)}</button>
                  <div className="flex gap-2.5">
                    <button type="button" className="btn btn-quiet flex-1 px-2" onClick={goBack}>Not now</button>
                    <RestoreButton className="btn-quiet flex-1" />
                  </div>
                </>
              )}
        </div>
      </main>
    </Screen>
  )
}
