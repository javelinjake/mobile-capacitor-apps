import type { Offer } from '@ld/native/unlock'
import { useGoBack } from '@ld/app-kit/router'
import { DAY, SOLD_LOOKS } from '@ld/mother-dough-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { CloseIcon, TickIcon } from '@/components/icons'
import { Kitchen } from '@/components/Kitchen'
import { RestoreButton } from '@/components/RestoreButton'
import { COLUMN, Screen } from '@/components/Screen'
import { timeNow } from '@/lib/clock'
import { JARS } from '@/lib/places'
import { useHim } from '@/lib/save/game'
import { buy, shopMode, useOffer } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'

const PROMISES = [SOLD_LOOKS.length === 11 ? 'Eleven jars and cloths' : `${SOLD_LOOKS.length} jars and cloths`, 'Your label goes with every split', 'Never pay to bring one back']

/** The one thing for sale. It changes how he looks, and nothing else. */
export function BuyScreen() {
  const { starter, ownsJars } = useHim()
  const goBack = useGoBack(JARS)
  const toast = useToast()
  const offer = useOffer()
  const [isBusy, setBusy] = useState(false)

  if (ownsJars || shopMode() === 'none')
    return <Navigate to={JARS} replace />

  async function buyIt(wanted: Offer) {
    setBusy(true)
    const outcome = await buy(wanted)
    setBusy(false)
    if (outcome === 'bought') {
      telemetry.track('jars_bought', { day: Math.max(0, Math.floor((timeNow() - starter.born) / DAY)) })
      toast.push('Thank you. They’re all yours.')
    }
    else if (outcome === 'pending') {
      toast.push('It needs a yes from somebody else first. They’ll turn up by themselves when it comes.')
    }
    else if (outcome === 'failed') {
      toast.push('That didn’t go through. Try again, or press Restore if you’ve already paid.', 'error')
    }
  }

  return (
    <Screen onBack={goBack}>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <Kitchen className="min-h-60 flex-1">
          <header className={`flex shrink-0 justify-end px-5 ${COLUMN}`} style={{ paddingTop: 'calc(var(--safe-top) + 1.25rem)' }}>
            <button type="button" className="btn btn-corner" aria-label="Close" onClick={goBack}><CloseIcon /></button>
          </header>
          <div className={`flex min-h-0 flex-1 items-end justify-center gap-1 px-4 pt-8 ${COLUMN}`}>
            <Jar look="tin" level={0.8} mood="rising" className="h-full max-h-52 min-w-0 flex-1" />
            <Jar look="sock" level={0.7} mood="justFed" className="h-full max-h-52 min-w-0 flex-1" />
            <Jar look="mustard" level={0.9} mood="doubled" className="h-full max-h-52 min-w-0 flex-1" />
          </div>
        </Kitchen>
        <div className={`flex shrink-0 flex-col px-6 pt-6 short:pt-4 ${COLUMN}`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1rem)' }}>
          <h1 className="text-[2rem]">Dress the jar</h1>
          <p className="mt-2 text-lg leading-snug">{`A tin, a teapot, a football sock over the top. ${starter.name} won’t rise any faster.`}</p>
          <ul className="mt-4 flex flex-col gap-2.5 short:mt-3 short:gap-1.5">
            {PROMISES.map(promise => (
              <li key={promise} className="flex items-center gap-3 text-lg font-extrabold">
                <TickIcon />
                {promise}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col short:mt-4">
            {offer === null
              ? <p role="status" className="flex min-h-16 items-center justify-center text-center text-[1.0625rem] font-bold">The store isn’t answering. Try again when you’ve got signal.</p>
              : (
                  <button type="button" className="btn btn-primary btn-main" disabled={!offer || isBusy} onClick={() => offer && void buyIt(offer)}>
                    {offer ? `${offer.price} for the set` : 'Asking the store'}
                  </button>
                )}
            <p className="mt-3 text-center text-base">One payment. No subscription.</p>
            <RestoreButton className="btn btn-words mt-1" />
          </div>
        </div>
      </main>
    </Screen>
  )
}
