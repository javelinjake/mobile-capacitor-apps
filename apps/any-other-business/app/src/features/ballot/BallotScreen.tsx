import type { Offer } from '@ld/native/one-off-purchase'
import type { ReactNode } from 'react'
import { ENDING_IDS, MOTIONS } from '@ld/any-other-business-core'
import { useToast } from '@ld/ui'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Portrait } from '@/components/birds/Portrait'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, TitleBar } from '@/components/Screen'
import { MEETING, TITLE } from '@/lib/places'
import { startTerm } from '@/lib/play'
import { game, useSave } from '@/lib/save/game'
import { shop, useOffer } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'

/** Which term the ballot paper is for: the one after those already served. */
const nextTerm = () => game.getView().save.termsPlayed + 1

function Option({ title, text, isMarked = false }: { title: string, text: string, isMarked?: boolean }) {
  return (
    <li className="flex items-center gap-4 border-b-[3px] border-ink py-3">
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-extrabold leading-tight">{title}</span>
        <span className="mt-1 block text-base leading-snug text-pencil">{text}</span>
      </span>
      <span className="flex h-[3.75rem] w-[3.75rem] shrink-0 items-center justify-center border-4 border-ink" aria-hidden="true">
        {isMarked
          ? <svg viewBox="0 0 24 24" className="h-9 w-9 text-chamber" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><path d="M4 4l16 16M20 4L4 20" /></svg>
          : null}
      </span>
    </li>
  )
}

/** What the paper says about money. The price is always the store’s own. */
function smallPrint(offer: Offer | null | undefined): string {
  if (offer !== null)
    return 'One payment, no subscription. Works on every device on the same store account.'
  if (shop.mode() === 'none')
    return 'More terms are only sold in the phone app, not on this page. Your endings are safe here.'
  return 'The store isn’t answering, so there’s no price to show you. Try again when you’ve got signal.'
}

function BallotPaper({ offer }: { offer: Offer | null | undefined }) {
  return (
    <article className="sheet-edge bg-paper px-[1.375rem] py-5 text-ink">
      <h1 className="font-display text-[1.75rem] leading-tight">Ballot paper</h1>
      <p className="mb-3.5 mt-1.5 text-base leading-snug">
        Your first term was free. Vote for
        {' '}
        <strong className="font-extrabold">one</strong>
        {' '}
        option only.
      </p>
      <ul className="border-t-[3px] border-ink">
        <Option isMarked title="You, for as long as you last" text={`Every term, all ${MOTIONS.length} motions, ${ENDING_IDS.length} endings.${offer ? ` ${offer.price} once.` : ''}`} />
        <Option title="Not today" text="Keep your endings and read the minutes." />
      </ul>
      <div className="mt-4 flex items-center gap-3.5">
        <Portrait id="dot" crop="whole" className="h-[5.75rem] w-[5.75rem] shrink-0 rounded-full bg-sand short:h-16 short:w-16" />
        <p className="font-display text-lg leading-snug">“No adverts, dear. We had a vote about it.”</p>
      </div>
      <p className="mt-4 text-base leading-snug text-pencil">{smallPrint(offer)}</p>
    </article>
  )
}

/** Bought already, on this phone or another. Nothing to vote on. */
function AlreadyYours() {
  return (
    <article className="sheet-edge bg-paper px-[1.375rem] py-6 text-center text-ink">
      <h1 className="font-display text-[1.75rem] leading-tight">The job’s yours</h1>
      <p className="mt-2 text-base leading-snug">You’ve already voted for yourself. It was unanimous.</p>
    </article>
  )
}

/** The one purchase, asked for after the first term and never in the middle of a meeting. */
export function BallotScreen() {
  const { bought } = useSave()
  const [offer, askAgain] = useOffer()
  const navigate = useNavigate()
  const toast = useToast()
  const [isBuying, setBuying] = useState(false)
  const leave = () => void navigate(TITLE, { replace: true })

  useEffect(() => telemetry.track('ballot_seen', { term: nextTerm() }), [])

  function takeTheChair() {
    startTerm()
    void navigate(MEETING, { replace: true })
  }

  async function buy(chosen: Offer) {
    setBuying(true)
    const term = nextTerm()
    const outcome = await shop.buy(chosen)
    setBuying(false)
    if (outcome === 'bought') {
      telemetry.track('ballot_bought', { term })
      takeTheChair()
    }
    else if (outcome === 'pending') {
      toast.push('Your vote’s in the post. The game opens as soon as the store says yes.')
      leave()
    }
    else if (outcome === 'failed') {
      toast.push('That didn’t go through, and you haven’t been charged. Try again.', 'error')
    }
  }

  let main: ReactNode = null
  if (bought)
    main = <button type="button" className="btn btn-primary btn-main" onClick={takeTheChair}>Start a new term</button>
  else if (offer)
    main = <button type="button" className="btn btn-primary btn-main" disabled={isBuying} onClick={() => void buy(offer)}>{`Keep the job, ${offer.price}`}</button>
  else if (offer === undefined)
    main = <button type="button" className="btn btn-primary btn-main" disabled>Asking the store…</button>
  else if (shop.mode() === 'store')
    main = <button type="button" className="btn btn-primary btn-main" onClick={askAgain}>Ask the store again</button>

  return (
    <Screen background="bg-chamber-floor" onBack={leave}>
      <TitleBar icon="close" onBack={leave} />
      <main tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[1.125rem] pb-5 pt-1">
        {bought ? <AlreadyYours /> : <BallotPaper offer={offer} />}
      </main>
      <footer className="flex shrink-0 flex-col gap-2.5 px-[1.125rem] pb-4 pt-2">
        {main}
        {bought
          ? null
          : (
              <div className="flex gap-2.5 [&>*]:flex-auto">
                <button type="button" className="btn btn-line whitespace-nowrap px-1.5 text-base" onClick={leave}>Not today</button>
                {shop.mode() === 'none' ? null : <RestoreButton className="btn-line" />}
              </div>
            )}
      </footer>
    </Screen>
  )
}
