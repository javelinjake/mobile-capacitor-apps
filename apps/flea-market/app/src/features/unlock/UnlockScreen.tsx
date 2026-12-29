import type { OfferedFrom } from '@/lib/places'
import { FREE_JOBS, inWords, JOBS } from '@ld/flea-market-core'
import { useEffect } from 'react'
import { HallFrame } from '@/components/hall/HallFrame'
import { TickIcon } from '@/components/icons'
import { RestoreButton } from '@/components/RestoreButton'
import { game, useSave } from '@/lib/save/game'
import { shopMode, useOffer } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { usePurchase } from './use-purchase'

const REASONS = [
  `${inWords(JOBS.length - FREE_JOBS, true)} more jobs, and a line of pictures`,
  'Four more people to work out',
  'The Sunday fair, every week',
]

/** What the buying button says, which depends on the store answering. */
function buyingWords(offer: ReturnType<typeof useOffer>): string {
  if (offer)
    return `Buy it for ${offer.price}`
  return offer === undefined ? 'Asking the shop' : 'The shop isn’t answering'
}

interface UnlockScreenProps {
  from: OfferedFrom
  /** Paid for, now or before. */
  onOpen: () => void
  onBack: () => void
}

/** The one thing for sale, with the hall as it will be. It comes up by itself once, and never during a day. */
export function UnlockScreen({ from, onOpen, onBack }: UnlockScreenProps) {
  const { unlocked } = useSave()
  const offer = useOffer()
  const isForSale = shopMode() !== 'none'
  const { isBusy, buyIt } = usePurchase({
    onBought: () => {
      telemetry.track('buy_done', { from })
      onOpen()
    },
  })

  useEffect(() => {
    telemetry.track('buy_seen', { from })
    if (from === 'job')
      game.change(save => save.offered ? save : { ...save, offered: true })
  }, [from])

  return (
    <HallFrame
      onBack={onBack}
      jobsDone={JOBS.length}
      actions={(
        <>
          {unlocked
            ? <button type="button" className="btn btn-primary btn-main w-full" onClick={onOpen}>It’s yours already</button>
            : isForSale
              ? <button type="button" className="btn btn-primary btn-main w-full" disabled={!offer || isBusy} onClick={() => offer && void buyIt(offer)}>{buyingWords(offer)}</button>
              : null}
          <div className="mt-1.5 flex flex-wrap justify-center gap-x-6">
            {unlocked ? null : <button type="button" className="btn btn-ghost btn-words" onClick={onBack}>Not now</button>}
            {isForSale && !unlocked ? <RestoreButton className="btn btn-ghost btn-words">Restore a purchase</RestoreButton> : null}
          </div>
        </>
      )}
    >
      <h1 className="big-words text-[1.75rem]">Mend the rest of it</h1>
      <ul className="mt-3 flex flex-col gap-2 short:mt-2 short:gap-1">
        {REASONS.map(reason => (
          <li key={reason} className="flex gap-3 text-[1.1875rem] font-semibold leading-snug">
            <TickIcon />
            {reason}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[1.0625rem] leading-snug text-quiet short:mt-2">{isForSale ? 'One price, once. You never wait for energy, and there aren’t any adverts.' : 'The rest of the game is in the app, on iPhone and Android.'}</p>
    </HallFrame>
  )
}
