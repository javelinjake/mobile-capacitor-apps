import type { OfferedFrom } from '@/lib/places'
import { MATS, PUBS } from '@ld/treble-top-core'
import { useEffect } from 'react'
import { FACES as PICTURES } from '@/components/art/faces'
import { TickIcon } from '@/components/icons'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen } from '@/components/Screen'
import { game, useSave } from '@/lib/save/game'
import { shopMode, useOffer } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { usePurchase } from './use-purchase'

const LAST_PUB = PUBS.at(-1)!
const REASONS = [
  `${LAST_PUB.name}, the last pub`,
  'Two more landlords, each with a nasty rule',
  `All ${MATS.length} beer mats`,
  'Tonight’s run, every night',
]
/** The two landlords still to meet, leaning over the bar. The last is in front. */
const FACES = [
  { id: 'trev', place: 'right-[6%] w-[47%]' },
  { id: 'stan', place: 'left-[6%] w-[53%]' },
] as const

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
  onStartAgain: () => void
  onBack: () => void
}

/** The one thing for sale. It is only ever shown between runs or at the door of the last pub, never during a match. */
export function UnlockScreen({ from, onOpen, onStartAgain, onBack }: UnlockScreenProps) {
  const { unlocked, cabinet } = useSave()
  const offer = useOffer()
  const isForSale = shopMode() !== 'none'
  const hasBeatenTheFreePubs = from === 'door' || PUBS.filter(pub => pub.free).every(pub => pub.landlords.some(id => cabinet.landlords.includes(id)))
  const { isBusy, buyIt } = usePurchase({
    onBought: () => {
      telemetry.track('unlock_bought', { from })
      onOpen()
    },
  })

  useEffect(() => {
    telemetry.track('unlock_seen', { from })
    game.change(save => save.offered ? save : { ...save, offered: true })
  }, [from])

  return (
    <Screen onBack={onBack} insetBottom={false}>
      <div className="relative mx-auto mt-[calc(var(--safe-top)+3.25rem)] h-40 w-[22rem] max-w-full shrink-0 short:mt-[calc(var(--safe-top)+1rem)] short:h-28" aria-hidden="true">
        {FACES.map(({ id, place }) => <img key={id} src={PICTURES[id]} alt="" draggable={false} className={`absolute bottom-0 ${place}`} />)}
      </div>
      <main data-theme="card" className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-[1.75rem] bg-base-100 px-5 pt-7 text-base-content short:pt-5" style={{ paddingBottom: 'calc(var(--safe-bottom) + 0.75rem)' }}>
        <h1 className="big-words text-[1.6875rem] short:text-2xl">{hasBeatenTheFreePubs ? 'Two pubs beaten. One to go.' : 'The first two pubs are free'}</h1>
        <p className="mt-2.5 text-lg">{`${hasBeatenTheFreePubs ? 'That’s the free ones done' : 'Play them as often as you like'}. ${isForSale ? 'Buy the game once and it’s all yours.' : 'The rest of the game is in the app, on iPhone and Android.'}`}</p>
        <ul className="mb-4 mt-4 flex flex-col gap-3.5 short:gap-2">
          {REASONS.map(reason => (
            <li key={reason} className="flex gap-3 text-lg">
              <TickIcon />
              {reason}
            </li>
          ))}
        </ul>
        {isForSale ? <p className="text-[1.0625rem] font-bold">No ads and nothing else to buy.</p> : null}
        <div className="mt-auto flex flex-col gap-1 pt-4">
          {unlocked
            ? <button type="button" className="btn btn-primary btn-main mb-2 w-full" onClick={onOpen}>It’s yours already</button>
            : isForSale
              ? <button type="button" className="btn btn-primary btn-main mb-2 w-full" disabled={!offer || isBusy} onClick={() => offer && void buyIt(offer)}>{buyingWords(offer)}</button>
              : null}
          {from === 'door'
            ? <button type="button" className="btn btn-ghost btn-words w-full" onClick={onStartAgain}>Start again at The Anchor</button>
            : <button type="button" className="btn btn-ghost btn-words w-full" onClick={onBack}>Not now</button>}
          {isForSale && !unlocked ? <RestoreButton className="btn btn-ghost btn-words w-full text-base font-medium underline">Already bought it? Restore</RestoreButton> : null}
        </div>
      </main>
    </Screen>
  )
}
