import type { ReactNode } from 'react'
import { StepPips } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { ScreenContent, ScreenFooter } from './shell'

export interface IntroStep {
  id: string
  /** The card's one idea, in a few words. */
  title: string
  body: ReactNode
}

/**
 * A first-run explanation: a few cards, one at a time, with Next, pips and Skip, and the app's own action on the last
 * card ("Play"). It fills the screen under the header, with its buttons in a footer that never scrolls. Nothing may
 * start behind it (a clock, a question served): start that from `onDone`. Show it once (the app keeps a
 * `createSeenFlag` from the native package) and keep a way back to it in Settings (docs/mobile-ux.md, "Choices and
 * safety").
 */
export function IntroSteps({
  label,
  steps,
  onDone,
  doneLabel = 'Got it',
  nextLabel = 'Next',
  skipLabel = 'Skip',
}: {
  /** What is being explained, for a screen reader: "How to play". */
  label: string
  steps: IntroStep[]
  /** The last card's button, and Skip on any card before it. */
  onDone: () => void
  doneLabel?: string
  nextLabel?: string
  skipLabel?: string
}) {
  const [index, setIndex] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const current = Math.min(index, steps.length - 1)
  const step = steps[current]
  const last = current === steps.length - 1

  // Each new card is read out from its title; the first is left to the screen's own heading.
  useEffect(() => {
    if (current > 0)
      heading.current?.focus()
  }, [current])

  if (!step)
    return null

  return (
    <>
      <ScreenContent>
        <section aria-label={label} className="flex min-h-full flex-col justify-center gap-4 py-2">
          <p className="ld-label text-sm text-base-content/70">{`${current + 1} of ${steps.length}`}</p>
          {/* Keyed by card, so each one slides in. */}
          <div key={step.id} className="ld-rise flex flex-col gap-4">
            <h2 ref={heading} tabIndex={-1} className="ld-display text-5xl outline-none">{step.title}</h2>
            <div className="flex flex-col gap-3 text-xl leading-snug">{step.body}</div>
          </div>
        </section>
      </ScreenContent>
      <ScreenFooter className="flex-col gap-3">
        <StepPips label={`Card ${current + 1} of ${steps.length}`} states={steps.map((_, at) => (at < current ? 'done' : at === current ? 'current' : 'todo'))} className="self-center" />
        <div className="flex gap-2">
          {last
            ? null
            : <button type="button" className="btn btn-ghost ld-display min-h-14 text-xl" onClick={onDone}>{skipLabel}</button>}
          <button type="button" className="btn btn-primary ld-display min-h-14 flex-1 text-2xl" onClick={last ? onDone : () => setIndex(current + 1)}>{last ? doneLabel : nextLabel}</button>
        </div>
      </ScreenFooter>
    </>
  )
}
