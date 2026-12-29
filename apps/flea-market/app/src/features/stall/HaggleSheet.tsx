import type { CustomerView } from '@ld/flea-market-core'
import type { ReactNode } from 'react'
import type { Outcome } from './outcome'
import type { Mood } from '@/components/art/people'
import { cameUpBy, hasGone, inPounds, mostEverPaid, nameOf, personById, theThing, wouldHaveGoneTo } from '@ld/flea-market-core'
import { useEffect, useRef, useState } from 'react'
import { PersonPicture } from '@/components/art/PersonPicture'
import { ThingPicture } from '@/components/art/ThingPicture'
import { Sheet } from '@/components/Sheet'
import { wordsAtTheEnd } from './outcome'
import { PriceChoice } from './PriceChoice'

interface FaceToFaceProps { customer: CustomerView, mood: Mood, says: string, children?: ReactNode }

/** Them, what they want, and what they are saying about it. */
function FaceToFace({ customer: { who, wants, usual }, mood, says, children }: FaceToFaceProps) {
  return (
    <>
      <div className="flex shrink-0 items-center gap-2">
        <PersonPicture key={mood} who={who} mood={mood} className={`h-28 w-[6.25rem] object-contain short:h-[5.5rem] short:w-20 ${mood === 'cross' ? 'shake' : mood === 'pleased' ? 'hop' : ''}`} />
        <ThingPicture thing={wants} className="h-[6.25rem] w-[6.25rem] object-contain short:h-20 short:w-20" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.3125rem] font-bold leading-[1.18]">{nameOf(wants)}</h2>
          <p className="mt-0.5 text-[1.0625rem] text-quiet">{`Usually goes for ${inPounds(usual)}`}</p>
        </div>
      </div>
      <div role="status" className="bubble relative mt-3 flex min-h-[6.25rem] shrink-0 flex-col justify-center rounded-2xl bg-base-200 px-4 py-3 short:mt-2 short:min-h-[5.5rem] short:py-2">
        <p className="text-base font-bold text-quiet">{personById(who).name}</p>
        <p key={says} className="says text-[1.3125rem] font-semibold leading-tight">{`“${says}”`}</p>
      </div>
      {children}
    </>
  )
}

interface HaggleSheetProps {
  customer: CustomerView
  /** You have sold to them before, so you know what they are like. */
  isKnown: boolean
  hasButtons: boolean
  onAsk: (price: number) => void
  onTake: () => void
  /** Back to the stall with nothing settled. They stay where they were. */
  onLeave: () => void
}

/** Rounds to a notch of the slider, counting from where it starts. */
const toNotch = (price: number, { least, most, step }: CustomerView['slider']) => Math.min(most, Math.max(least, least + Math.round((price - least) / step) * step))

/** Haggling. It is given a `CustomerView`, which has nothing in it about how high they will go. */
export function HaggleSheet({ customer, isKnown, hasButtons, onAsk, onTake, onLeave }: HaggleSheetProps) {
  const { who, offer, cameUp, says, isCross, slider } = customer
  const person = personById(who)
  const [wanted, setWanted] = useState(slider.start)
  // They may have come up past what was being asked for.
  const price = hasButtons ? Math.min(slider.most, Math.max(slider.least, wanted)) : toNotch(wanted, slider)

  return (
    <Sheet
      label={`Selling to ${person.name}`}
      onClose={onLeave}
      actions={(
        <>
          <div className="flex gap-2.5">
            <button type="button" className="btn flex-1 bg-take px-2 text-quiet" onClick={onTake}>{`Take ${inPounds(offer)}`}</button>
            <button type="button" className="btn btn-primary flex-[1.4] px-2" disabled={price <= offer} data-autofocus data-one-tap onClick={() => onAsk(price)}>{`Ask for ${inPounds(price)}`}</button>
          </div>
          <p className="mt-2.5 min-h-[1.4rem] text-center text-[1.0625rem] text-quiet">{cameUp > 0 ? cameUpBy(person, cameUp) : ''}</p>
          <button type="button" className="btn btn-ghost btn-words mx-auto flex" onClick={onLeave}>Leave it for now</button>
        </>
      )}
    >
      <FaceToFace customer={customer} mood={isCross ? 'cross' : 'calm'} says={says}>
        <p className="mt-2.5 min-h-[1.4rem] text-[1.0625rem] font-bold leading-tight text-teal">{isKnown ? person.learned : ''}</p>
        <div className="mt-1"><PriceChoice slider={slider} price={price} hasButtons={hasButtons} onChange={setWanted} /></div>
      </FaceToFace>
    </Sheet>
  )
}

interface OutcomeSheetProps {
  outcome: Outcome
  /** “Show what they’d have paid” is on. */
  tellsMore: boolean
  onDone: () => void
}

const COINS = Array.from({ length: 9 }, (_, coin) => coin)

/** Sold, or gone. */
export function OutcomeSheet({ outcome, tellsMore, onDone }: OutcomeSheetProps) {
  const { happened, customer, isRecord } = outcome
  const person = personById(customer.who)
  const back = useRef<HTMLButtonElement>(null)
  // It takes over from the haggling, whose buttons have gone.
  useEffect(() => back.current?.focus({ preventScroll: true }), [])

  return (
    <Sheet
      label={happened.kind === 'sold' ? 'Sold' : 'Gone'}
      onClose={onDone}
      actions={<button ref={back} type="button" className="btn btn-primary btn-main w-full" data-autofocus onClick={onDone}>Back to the stall</button>}
    >
      <FaceToFace customer={customer} mood={happened.kind === 'sold' ? 'pleased' : 'cross'} says={wordsAtTheEnd(outcome)}>
        <div className="relative mt-4 min-h-[9.4rem] short:mt-3 short:min-h-[8rem]">
          {happened.kind === 'sold'
            ? (
                <>
                  <h3 className="big-words sold-price text-[2.25rem]">{`Sold for ${inPounds(happened.sale.price)}`}</h3>
                  {tellsMore
                    ? <p className="mt-1.5 text-[1.1875rem] font-semibold">{happened.wouldHave > happened.sale.price ? wouldHaveGoneTo(person, happened.wouldHave) : 'That was every penny they had.'}</p>
                    : null}
                  {isRecord ? <p className="mt-1 text-[1.125rem] font-medium text-quiet">{mostEverPaid(person)}</p> : null}
                  <span aria-hidden="true" className="coins">{COINS.map(coin => <i key={coin} />)}</span>
                </>
              )
            : (
                <>
                  <h3 className="big-words text-[2.25rem]">{hasGone(person)}</h3>
                  <p className="mt-1.5 text-[1.1875rem] font-semibold">{`You pushed too hard. You’ve still got the ${theThing(happened.thing)}.`}</p>
                </>
              )}
        </div>
      </FaceToFace>
    </Sheet>
  )
}
