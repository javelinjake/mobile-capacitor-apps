import type { OfferedFrom } from '@/lib/places'
import { dogOf, findField, hasNoAds, openUp } from '@ld/thatll-do-core'
import { useEffect, useState } from 'react'
import { StillField } from '@/components/field/StillField'
import { TickIcon } from '@/components/icons'
import { RestoreButton } from '@/components/RestoreButton'
import { BackButton, Screen } from '@/components/Screen'
import { game, useSave } from '@/lib/save/game'
import { usePrices } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { usePurchase } from '@/lib/use-purchase'

const REASONS = ['Strays fetched after any field', 'Mist, the blue merle, moves in', 'Works on all your phones and tablets']

/** The one advert in the game, and how never to see it again. */
export function NoAdsScreen({ from, onDone }: { from: OfferedFrom, onDone: () => void }) {
  const save = useSave()
  const prices = usePrices()
  const price = prices?.no_ads
  const { isBusy, buyIt } = usePurchase({ thanks: 'Thank you. No ads, ever.', from, onBought: onDone })
  const [{ field, flock }] = useState(() => openUp(findField(12)!, 172, 'no ads'))

  useEffect(() => {
    telemetry.track('buy_seen', { product: 'no_ads', from })
    // After the neighbour's third trip it is only ever offered once.
    if (from === 'neighbour')
      game.change(now => now.neighbour.offered ? now : { ...now, neighbour: { ...now.neighbour, offered: true } })
  }, [from])

  return (
    <Screen onBack={onDone} isWide insetBottom={false}>
      <div className="relative h-[36%] max-h-[20rem] shrink-0 short:h-[20%]">
        <StillField field={field} flock={flock} dog={dogOf(save)} middle="inset-x-0 top-0 mt-[-37%] aspect-[390/620]" />
        <div className="absolute left-3.5 z-10" style={{ top: 'calc(var(--safe-top) + 0.875rem)' }}><BackButton onBack={onDone} /></div>
      </div>
      <main className="relative z-10 -mt-7 flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-[1.875rem] bg-base-100">
        <div className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col px-[1.125rem] pt-5" style={{ paddingBottom: 'calc(var(--safe-bottom) + 0.75rem)' }}>
          <h1 className="text-[2.25rem] font-extrabold leading-tight">No ads, ever</h1>
          <p className="mt-1.5 text-[1.1875rem] font-medium leading-snug">There’s only one kind of ad here: the one that sends the neighbour out for your strays. Buy this and he goes out for nothing.</p>
          <ul className="my-5 flex flex-col gap-3 short:my-3 short:gap-1.5">
            {REASONS.map(reason => (
              <li key={reason} className="flex items-start gap-3 text-[1.1875rem] font-semibold leading-snug">
                <span className="text-leaf"><TickIcon /></span>
                {reason}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col items-center gap-1.5">
            {hasNoAds(save)
              ? <button type="button" className="btn btn-primary btn-main w-full" onClick={onDone}>It’s yours already</button>
              : (
                  <>
                    <button type="button" className="btn btn-primary btn-main w-full" disabled={!price || isBusy} onClick={() => buyIt('no_ads')}>
                      {price ? `Buy it for ${price}` : prices === undefined ? 'Asking the shop' : 'The shop isn’t answering'}
                    </button>
                    <button type="button" className="btn btn-plain" onClick={onDone}>No thanks</button>
                    <RestoreButton />
                  </>
                )}
          </div>
        </div>
      </main>
    </Screen>
  )
}
