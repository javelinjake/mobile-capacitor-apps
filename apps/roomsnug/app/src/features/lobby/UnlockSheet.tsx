import type { Offer } from '@ld/roomsnug-content/offers'
import type { PackInfo, RoomView } from '@ld/roomsnug-core'
import { useDialogFocus } from '@ld/react-utils'
import { offersFor } from '@ld/roomsnug-content/offers'
import { getTheme } from '@ld/roomsnug-content/themes'
import { BoxButton, BoxPanel, ChoiceRow, Tag } from '@ld/ui'
import { useRef, useState } from 'react'
import { Heading, Screen, ScreenActions } from '@/components/boxlid/Screen'
import { useServerNow } from '@/hooks/use-room'
import { buyOffer, restorePurchases } from '@/lib/room/purchase'

/** One thing to buy: its price, what is in it (from the offer's data), and a shadow only while it is the chosen one. */
function OfferRow({ item, chosen, onPick }: { item: Offer, chosen: boolean, onPick: () => void }) {
  return (
    <ChoiceRow
      type="radio"
      name="offer"
      className="min-h-16 items-start"
      checked={chosen}
      selected={chosen}
      onChange={onPick}
      end={<span className="ld-display ld-tabular text-[22px]">{item.priceLabel}</span>}
    >
      <span className="flex flex-col gap-1 py-1">
        <span className="text-base font-bold">{item.title}</span>
        <span className="text-[13px]">{item.subtitle}</span>
        <ul className="mt-0.5 flex list-disc flex-col pl-4 text-[13px] font-semibold">
          {item.includes.map(line => <li key={line}>{line}</li>)}
        </ul>
      </span>
    </ChoiceRow>
  )
}

const NOT_OPEN = 'Buying is not open yet. Nothing has been charged.'

/** Unlock a pack for the room. Any player can buy, not only the host. The offers are data, featured ones first. */
export function UnlockSheet({ room, pack, onClose }: { room: RoomView, pack: PackInfo, onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useDialogFocus(true, ref, onClose)
  // Offers come and go by date: the room's clock decides, not this phone's.
  const now = useServerNow(60_000)
  const offers = offersFor(pack.id, now, getTheme(room.themeId).featuredOffers)
  const own = offers.filter(item => item.packs !== 'all')
  const everything = offers.filter(item => item.packs === 'all')
  // The pack the player tapped starts chosen; the everything offer is there to switch to, not picked for them.
  const [picked, setPicked] = useState((own[0] ?? offers[0])?.id)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const offer = offers.find(item => item.id === picked) ?? offers[0]

  const buy = async () => {
    if (!offer)
      return
    setBusy(true)
    setMessage(null)
    const result = await buyOffer(offer)
    setBusy(false)
    if (result === 'not-open')
      setMessage(NOT_OPEN)
    else
      onClose()
  }

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`Unlock the ${pack.title}`} tabIndex={-1} className="fixed inset-0 z-30 outline-none">
      <Screen chip={`Room ${room.code}`}>
        <BoxPanel shadow className="flex flex-col items-start gap-2 px-4 py-3.5">
          <Tag tilt className="px-2 py-1 text-[13px]">{pack.title}</Tag>
          <Heading size="lg">Unlock it for the whole room</Heading>
          <p className="text-[15px]">One person buys. Everyone here plays, in this room and any room you host.</p>
        </BoxPanel>

        {offers.length > 0
          ? (
              <fieldset className="flex flex-col gap-2.5">
                <legend className="sr-only">Choose what to buy</legend>
                {own.length > 0 ? own.map(item => <OfferRow key={item.id} item={item} chosen={item.id === offer?.id} onPick={() => setPicked(item.id)} />) : null}
                {everything.length > 0
                  ? (
                      <>
                        {own.length > 0 ? <h2 className="rs-label mt-1">Or get everything</h2> : null}
                        {everything.map(item => <OfferRow key={item.id} item={item} chosen={item.id === offer?.id} onPick={() => setPicked(item.id)} />)}
                      </>
                    )
                  : null}
              </fieldset>
            )
          : <BoxPanel dashed className="bg-base-100 px-3 py-2.5 text-sm font-bold">This pack is not on sale right now.</BoxPanel>}

        <BoxPanel className="flex flex-col gap-1 px-3 py-2.5">
          <span className="text-sm font-bold">Covers everyone in your room, and every room you host.</span>
          <span className="text-[13px]">No one else has to buy.</span>
        </BoxPanel>

        {message ? <p role="alert" className="ld-box px-2.5 py-2 text-sm font-bold">{message}</p> : null}

        <ScreenActions>
          <BoxButton tone="accent" size="lg" disabled={!offer} busy={busy} busyLabel="Buying" onClick={() => void buy()}>
            {offer ? `Buy for ${offer.priceLabel}` : 'Buy'}
          </BoxButton>
          <BoxButton onClick={onClose}>Not now</BoxButton>
        </ScreenActions>
        <div className="flex flex-col gap-1">
          <p className="ld-display text-[22px] leading-tight">Paid once. No subscription.</p>
          <p className="text-xs font-semibold">Charged by the App Store or Google Play when buying opens.</p>
          <button type="button" className="rs-link self-start text-[13px]" onClick={() => void restorePurchases().then(() => setMessage('Restoring purchases is not open yet.'))}>
            Restore purchases
          </button>
        </div>
      </Screen>
    </div>
  )
}
