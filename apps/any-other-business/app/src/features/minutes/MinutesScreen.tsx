import type { Decision, FactId, MeterMove, Minutes, Term } from '@ld/any-other-business-core'
import { FACTS, isEchoNext, minutesOf, monthName, monthOf, motionById, MOTIONS, regular, WELCOME } from '@ld/any-other-business-core'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { MeterIcon } from '@/components/MeterIcon'
import { Screen, ScreenFoot } from '@/components/Screen'
import { Stamp } from '@/components/Stamp'
import { METER_NAMES } from '@/lib/meter-names'
import { TITLE } from '@/lib/places'
import { turnThePage } from '@/lib/play'
import { playSound } from '@/lib/sounds/sounds'
import { changeInWords, counted } from '@/lib/words'

function DecisionRow({ decision }: { decision: Decision }) {
  const motion = motionById(MOTIONS, decision.motion)
  const isCarried = decision.side === 'yes' || decision.motion === WELCOME
  return (
    <li className="ruled flex items-center justify-between gap-3 py-2.5">
      <span className="min-w-0">
        <span className="block font-display text-lg leading-tight">{motion?.title ?? 'A motion since withdrawn'}</span>
        <span className="block text-base leading-snug text-pencil">{`${regular(decision.regular).name}. ${motion?.aside ?? ''}`}</span>
      </span>
      {isCarried ? <Stamp size="small">Carried</Stamp> : <Stamp size="small" ink="dark">Rejected</Stamp>}
    </li>
  )
}

function WhereItLeavesYou({ moves }: { moves: MeterMove[] }) {
  return (
    <section>
      <h2 className="mb-2 mt-4 text-base font-bold">Where that leaves you</h2>
      <ul className="flex">
        {moves.map(({ meter, value, change }) => (
          <li key={meter} className="flex min-w-0 flex-1 flex-col items-center">
            <span className="rounded-[0.625rem] bg-chamber p-[0.1875rem]"><MeterIcon meter={meter} className="h-[1.875rem] w-[1.875rem]" /></span>
            <span className="sr-only">{METER_NAMES[meter]}</span>
            <span className="mt-0.5 text-lg font-extrabold leading-tight">{value}</span>
            <span className="text-sm text-pencil">{changeInWords(change)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** What the last chair left behind, read out once at the first meeting. */
function StillInForce({ byLaws }: { byLaws: FactId[] }) {
  return (
    <section className="mt-3">
      <h2 className="text-base font-bold">Still in force from last time</h2>
      <ul className="text-base leading-snug text-pencil">
        {byLaws.map(fact => <li key={fact}>{FACTS[fact].byLaw}</li>)}
      </ul>
    </section>
  )
}

function Present({ minutes }: { minutes: Minutes }) {
  return (
    <p className="mt-3 text-base leading-snug text-pencil">
      {`Present: the chair, ${counted(minutes.birds, 'bird')}, ${minutes.alsoPresent}. Apologies: ${minutes.apologies}.`}
    </p>
  )
}

interface MinutesScreenProps {
  term: Term
  /** What the last chair left behind, at the first meeting of a term. Empty after that. */
  byLaws: FactId[]
}

/** After every fourth motion: what was decided, as the clerk saw it. */
export function MinutesScreen({ term, byLaws }: MinutesScreenProps) {
  const navigate = useNavigate()
  const minutes = minutesOf(term)

  useEffect(() => playSound('slide'), [])

  return (
    <Screen onBack={() => void navigate(TITLE)}>
      <main className="flex min-h-0 flex-1 flex-col px-[1.125rem] pb-2.5" style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}>
        <article tabIndex={0} className="sheet-edge ld-fade-in min-h-0 overflow-y-auto overscroll-contain rounded-md bg-paper px-5 py-5 text-ink">
          <header className="border-b-[3px] border-double border-ink pb-3 text-center">
            <p className="text-base font-semibold">Great Dabbling Parish Council</p>
            <h1 className="mt-1 font-display text-[1.6875rem] leading-tight">{`Minutes, ${minutes.month}`}</h1>
          </header>
          {minutes.written
            ? (
                <>
                  <Present minutes={minutes} />
                  {byLaws.length > 0 ? <StillInForce byLaws={byLaws} /> : null}
                  <ul className="mt-1">
                    {minutes.decisions.map(decision => <DecisionRow key={decision.motion} decision={decision} />)}
                  </ul>
                </>
              )
            : <p className="px-3 py-12 text-center font-display text-lg leading-snug">There are no minutes. You voted for that. Mr Rook would like it noted, and can’t.</p>}
          <WhereItLeavesYou moves={minutes.moves} />
          {minutes.written ? <p className="mt-4 font-display text-base leading-snug">{minutes.closingLine}</p> : null}
        </article>
      </main>
      <ScreenFoot>
        <button type="button" className="btn btn-primary btn-main flex-1 px-3 text-lg" onClick={turnThePage}>
          {isEchoNext(term) ? 'See what The Echo made of it' : `On to ${monthName(monthOf(term.count))}`}
        </button>
      </ScreenFoot>
    </Screen>
  )
}
