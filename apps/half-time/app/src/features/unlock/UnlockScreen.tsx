import type { Save } from '@ld/half-time-core'
import type { OfferedFrom } from '@/lib/places'
import { DAYS, recordOf } from '@ld/half-time-core'
import { useEffect } from 'react'
import { BoltIcon, CloseIcon } from '@/components/icons'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen } from '@/components/Screen'
import { game, useSave } from '@/lib/save/game'
import { useOffer } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { useGoBack } from '@/lib/use-go-back'
import { SixDays } from './SixDays'
import { usePurchase } from './use-purchase'

const REASONS = [`All ${DAYS.length} days`, 'Every daily grid you’ve missed', 'No ads, no subscription']

function whatsToCome(save: Save): string {
  const hasDoneTheFree = DAYS.every(day => !day.isFree || recordOf(save, day.id).best)
  return hasDoneTheFree
    ? 'You’ve done a Tuesday, a soap and a cup final. Still to come: a turkey in every oven at noon.'
    : 'A gale, a royal wedding, a heatwave, and a turkey in every oven at noon.'
}

/** What the buying button says, which depends on the store answering. */
function buyingWords(offer: ReturnType<typeof useOffer>): string {
  if (offer)
    return `${offer.price}, once`
  return offer === undefined ? 'Asking the shop' : 'The shop isn’t answering'
}

/** The one thing for sale. */
export function UnlockScreen({ from }: { from: OfferedFrom }) {
  const goBack = useGoBack()
  const offer = useOffer()
  const save = useSave()
  const { isBusy, buyIt } = usePurchase({
    onBought: () => {
      telemetry.track('unlock_bought', { from })
      goBack()
    },
  })

  useEffect(() => {
    telemetry.track('unlock_seen', { from })
    // After Cup final it is only ever offered once.
    if (from === 'cup-final')
      game.change(now => now.offered ? now : { ...now, offered: true })
  }, [from])

  return (
    <Screen onBack={goBack}>
      <div className="relative -mx-4 shrink-0 bg-night sm:mx-0 sm:mt-6 sm:rounded-[1.625rem]" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="mx-4 h-[20rem] max-h-[38dvh] short:max-h-[30dvh]"><SixDays /></div>
        <button type="button" className="btn btn-ghost absolute right-7 h-12 w-12 p-0 text-white hover:bg-hill sm:right-3" style={{ top: 'calc(var(--safe-top) + 0.75rem)' }} aria-label="Close" onClick={goBack}><CloseIcon /></button>
      </div>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-[1.125rem] pb-4 pt-6 short:pt-4">
        <h1 className="text-[1.9375rem] font-extrabold leading-[1.1] tracking-[-0.02em]">Nine more days of this</h1>
        <p className="mt-2.5 text-lg leading-[1.42] short:leading-snug">{whatsToCome(save)}</p>
        <ul className="my-6 flex flex-col gap-2.5 short:my-3.5 short:gap-1.5">
          {REASONS.map(reason => (
            <li key={reason} className="flex items-center gap-3 text-lg font-semibold">
              <BoltIcon />
              {reason}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col gap-3">
          {save.unlocked
            ? <button type="button" className="btn btn-secondary btn-main w-full" onClick={goBack}>It’s yours already</button>
            : (
                <>
                  <button type="button" className="btn btn-secondary btn-main h-[4.125rem] w-full text-[1.4375rem]" disabled={!offer || isBusy} onClick={() => offer && void buyIt(offer)}>{buyingWords(offer)}</button>
                  <div className="flex gap-2.5">
                    <button type="button" className="btn btn-neutral flex-1 px-2" onClick={goBack}>Not now</button>
                    <RestoreButton className="flex-1" />
                  </div>
                </>
              )}
        </div>
      </main>
    </Screen>
  )
}
