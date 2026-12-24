import type { FieldResult } from '@ld/thatll-do-core'
import type { ReactNode } from 'react'
import { FIELDS, findField, isOpen } from '@ld/thatll-do-core'
import { useEffect, useRef } from 'react'
import { DogMark } from '@/components/field/animals'
import { Lambs, LeftOut } from '@/components/field/MiniFlock'
import { Panel } from '@/components/Panel'
import { Stars } from '@/components/Stars'
import { useSave } from '@/lib/save/game'
import { playSound } from '@/lib/sounds/sounds'
import { allHomeWords, fetchedWords, lambsWords, leftOutWords, tooManyWords } from './result-words'
import { useNeighbour } from './use-neighbour'

/** Rusty moves in after this one. */
const RUSTYS_FIELD = 5

function Heading({ children, stars, size }: { children: string, stars: FieldResult['stars'], size: 'big' | 'small' }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    // Said by a screen reader as soon as the field ends.
    ref.current?.focus({ preventScroll: true })
    let star = 0
    const bells = setInterval(() => {
      if (star < stars)
        playSound('star', 0.6, { rate: 1 + star * 0.12 })
      star++
    }, 280)
    return () => clearInterval(bells)
  }, [stars])
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 ref={ref} tabIndex={-1} className={`min-w-0 font-extrabold leading-tight outline-none ${size === 'big' ? 'text-[2.25rem]' : 'text-[1.625rem]'}`}>{children}</h2>
      <Stars count={stars} size={size === 'big' ? 46 : 34} isNew className="thin:[&>svg]:h-8 thin:[&>svg]:w-8" />
    </div>
  )
}

function Note({ picture, children }: { picture: ReactNode, children: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5 rounded-[1.5rem] bg-quiet px-4 py-4 text-[1.1875rem] font-semibold leading-snug short:py-2.5">
      {picture}
      <p className="min-w-0 flex-1">{children}</p>
    </div>
  )
}

export interface ResultActions {
  onNext: () => void
  /** Undoes a new field that lost some, or plays the same one again for nothing. */
  onAgain: () => void
  onFields: () => void
}

/** The way on: the next field, or the list of them when the next one is shut or there are no more. */
function NextButton({ result, onNext, onFields, words = 'Next field', isMain = true }: { result: FieldResult, words?: string, isMain?: boolean } & Omit<ResultActions, 'onAgain'>) {
  const canGoOn = isOpen(useSave(), result.id + 1)
  const look = isMain ? 'btn-primary btn-main w-full' : 'btn-secondary min-w-0 flex-1 px-3'
  return <button type="button" className={`btn ${look}`} onClick={canGoOn ? onNext : onFields}>{canGoOn ? words : 'See the fields'}</button>
}

function AllHome({ result, noDusk, onNext, onAgain, onFields }: { result: FieldResult, noDusk: boolean } & ResultActions) {
  const next = findField(result.id + 1)
  const isShut = !isOpen(useSave(), result.id + 1)
  return (
    <div className="flex flex-col gap-4 pb-3 pt-5 short:gap-2.5 short:pt-3.5">
      <div>
        <Heading stars={result.stars} size="big">All home</Heading>
        <p className="mt-1.5 text-xl font-medium leading-snug">{allHomeWords(result, noDusk)}</p>
      </div>
      {result.lambs > 0 ? <Note picture={<Lambs count={result.lambs} className="h-[3.25rem] w-16 shrink-0" />}>{lambsWords(result.lambs, result.flock)}</Note> : null}
      {result.isNew && result.id === RUSTYS_FIELD
        ? <Note picture={<svg viewBox="-24 -46 48 100" className="h-16 w-10 shrink-0" aria-hidden="true"><DogMark dog="rusty" x={0} y={0} shadow="none" /></svg>}>Rusty’s moved into the Kennel. Same job, redder coat.</Note>
        : null}
      {result.isNew && result.id === FIELDS.length ? <p className="text-lg font-medium leading-snug">That’s every field there is. There’s a new trial every Monday.</p> : null}
      {next && isShut
        ? (
            <p className="text-lg font-medium leading-snug">
              The Fell wants 200 sheep, and you’ve got
              {result.flock}
              . Three stars at an old field bring lambs.
            </p>
          )
        : null}
      <NextButton result={result} onNext={onNext} onFields={onFields} />
      <button type="button" className="btn btn-plain self-center" onClick={onAgain}>Do it again</button>
    </div>
  )
}

function NearlyAllHome({ result, onNext, onAgain, onFields }: { result: FieldResult } & ResultActions) {
  const { strays, isOut, second, ask, foot, fetched } = useNeighbour()
  // The number changes when they are fetched, and the words with it.
  const { flock } = useSave()
  const canAsk = result.isNew && strays > 0

  return (
    <div className="flex flex-col gap-3.5 pb-4 pt-5 short:gap-2.5 short:pb-2 short:pt-3.5">
      <Heading stars={result.stars} size="small">{fetched > 0 ? 'All found' : 'Nearly all home'}</Heading>
      <LeftOut strays={fetched > 0 ? 0 : result.lost} className="h-32 w-full short:h-20" />
      <p role="status" className="min-h-[3.4rem] text-xl font-semibold leading-snug">{fetched > 0 ? fetchedWords(fetched, flock) : leftOutWords({ ...result, flock })}</p>
      {canAsk
        ? (
            <>
              <button type="button" className="btn btn-primary h-auto min-h-[4.75rem] w-full flex-col gap-0.5 rounded-[2.375rem] px-3 py-2" disabled={isOut} onClick={ask}>
                <span className="text-[1.1875rem] font-bold">{isOut ? 'He’s gone to look' : `Ask the neighbour to fetch ${result.lost === 1 ? 'it' : 'them'}`}</span>
                {second ? <span className="text-base font-semibold">{second}</span> : null}
              </button>
              <div className="flex gap-2.5">
                <button type="button" className="btn btn-secondary min-w-0 flex-1 px-3" disabled={isOut} onClick={onAgain}>Again</button>
                <NextButton result={result} onNext={onNext} onFields={onFields} words={`Go on with ${flock}`} isMain={false} />
              </div>
              <p className="min-h-6 text-center text-[1.0625rem] font-medium">{foot}</p>
            </>
          )
        : (
            <>
              <NextButton result={result} onNext={onNext} onFields={onFields} />
              {fetched > 0 ? null : <button type="button" className="btn btn-plain self-center" onClick={onAgain}>Do it again</button>}
            </>
          )}
    </div>
  )
}

function TooMany({ result, onAgain, onFields }: { result: FieldResult } & Omit<ResultActions, 'onNext'>) {
  return (
    <div className="flex flex-col gap-3.5 pb-4 pt-5 short:gap-2.5 short:pt-3.5">
      <Heading stars={0} size="small">Too many left out</Heading>
      <LeftOut strays={result.lost} className="h-32 w-full short:h-20" />
      <p className="text-xl font-semibold leading-snug">{tooManyWords(result)}</p>
      <button type="button" className="btn btn-primary btn-main w-full" onClick={onAgain}>Again</button>
      <button type="button" className="btn btn-plain self-center" onClick={onFields}>See the fields</button>
    </div>
  )
}

/** How it went, over the bottom of the field. */
export function ResultPanel({ result, noDusk, ...actions }: { result: FieldResult, noDusk: boolean } & ResultActions) {
  return (
    <>
      {result.lost > 0 ? <div aria-hidden="true" className="ld-fade-in absolute inset-0 bg-ink/45" /> : null}
      <Panel className="ld-rise overflow-y-auto">
        {result.stars === 0
          ? <TooMany result={result} {...actions} />
          : result.lost > 0
            ? <NearlyAllHome result={result} {...actions} />
            : <AllHome result={result} noDusk={noDusk} {...actions} />}
      </Panel>
    </>
  )
}
