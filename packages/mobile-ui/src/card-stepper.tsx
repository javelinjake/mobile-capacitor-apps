import type { KeyboardEvent, ReactNode } from 'react'
import { useEffect, useId, useRef, useState } from 'react'

export interface StepperCard {
  id: string
  content: ReactNode
}

const defaultCounter = (index: number, total: number) => `${index + 1} of ${total}`

function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function')
    return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-effects')
}

/**
 * Cards one at a time, side by side in a strip that snaps (story 1 of 4). A swipe moves between them with the
 * browser's own scroll snapping, no gesture code; Next goes on and wraps to the first (shown only with a mouse or trackpad, not on a touch screen); the arrow keys step while the
 * strip has focus; the pips under the strip jump to a card. The counter follows whichever card is in view.
 *
 * It shows that there is more to swipe: the next card's edge peeks in at the right, and with `hint` the strip edges
 * sideways once and back a moment after it appears (not under reduced motion). Pass `hint` the first few times a
 * player sees it, then stop; `onHinted` says when it has run.
 *
 * `compact` is for a strip above something else on the screen (stories over a grid): the counter moves down beside
 * the pips, so the strip is one line shorter and the cards start at its top.
 *
 * Full bleed: the strip pads itself by 1rem on each side, so place it edge to edge.
 */
export function CardStepper({
  label,
  cards,
  counter = defaultCounter,
  nextLabel = 'Next',
  footer,
  hint = false,
  onHinted,
  compact = false,
  className = '',
}: {
  label: string
  cards: StepperCard[]
  counter?: (index: number, total: number) => string
  nextLabel?: string
  /** Shown beside the Next button, for the current card ("Up next: Tom's panic buys"). */
  footer?: (index: number) => ReactNode
  hint?: boolean
  onHinted?: () => void
  compact?: boolean
  className?: string
}) {
  const [index, setIndex] = useState(0)
  const strip = useRef<HTMLDivElement>(null)
  const slides = useRef<Array<HTMLDivElement | null>>([])
  const stripId = useId()
  const total = cards.length
  const current = Math.min(index, Math.max(0, total - 1))

  // The counter follows the card that is mostly in view, whether it got there by swipe, key or button.
  useEffect(() => {
    const root = strip.current
    if (!root || typeof IntersectionObserver === 'undefined')
      return
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting)
          setIndex(Number((entry.target as HTMLElement).dataset.index ?? 0))
      }
    }, { root, threshold: 0.6 })
    slides.current.forEach(slide => slide && observer.observe(slide))
    return () => observer.disconnect()
  }, [total])

  // One sideways nudge and back, so a swipe is the obvious thing to try. It counts as shown only once it has moved, so
  // a Strict Mode remount (or a new `onHinted` from a re-render) before then does not swallow it.
  const hinted = useRef(false)
  const onHintedRef = useRef(onHinted)
  useEffect(() => {
    onHintedRef.current = onHinted
  }, [onHinted])
  useEffect(() => {
    const root = strip.current
    if (!hint || hinted.current || total < 2 || !root || typeof root.scrollBy !== 'function' || prefersReducedMotion())
      return
    let nudged = false
    const finish = (behavior: ScrollBehavior) => {
      nudged = false
      hinted.current = true
      root.scrollBy({ left: -64, behavior })
      onHintedRef.current?.()
    }
    const out = window.setTimeout(() => {
      nudged = true
      root.scrollBy({ left: 64, behavior: 'smooth' })
    }, 900)
    const back = window.setTimeout(() => finish('smooth'), 1400)
    return () => {
      window.clearTimeout(out)
      window.clearTimeout(back)
      // Stopped halfway: put the strip back.
      if (nudged)
        finish('auto')
    }
  }, [hint, total])

  const go = (target: number, wrapped = false) => {
    if (total === 0)
      return
    const next = ((target % total) + total) % total
    setIndex(next)
    const root = strip.current
    const slide = slides.current[next]
    const first = slides.current[0]
    if (root && slide && first && typeof root.scrollTo === 'function')
      root.scrollTo({ left: slide.offsetLeft - first.offsetLeft, behavior: wrapped || prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' && current < total - 1) {
      event.preventDefault()
      go(current + 1)
    }
    else if (event.key === 'ArrowLeft' && current > 0) {
      event.preventDefault()
      go(current - 1)
    }
  }

  if (total === 0)
    return null

  return (
    <section aria-roledescription="carousel" aria-label={label} className={`flex flex-col gap-2 ${className}`}>
      {compact ? null : <p className="ld-label px-4 text-sm text-base-content/70" aria-live="polite" aria-atomic="true">{counter(current, total)}</p>}
      <div
        ref={strip}
        id={stripId}
        // Focusable so the arrow keys work; the slides inside are named.
        tabIndex={0}
        aria-label={label}
        // The padding and scroll padding keep each card off the edge; cards narrower than the strip let the next one
        // show at the right.
        className="ld-no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4"
        onKeyDown={onKeyDown}
      >
        {cards.map((card, cardIndex) => (
          <div
            key={card.id}
            ref={(node) => {
              slides.current[cardIndex] = node
            }}
            role="group"
            aria-roledescription="slide"
            aria-label={counter(cardIndex, total)}
            data-index={cardIndex}
            className={`${total > 1 ? 'w-[86%]' : 'w-full'} shrink-0 snap-start snap-always`}
          >
            {card.content}
          </div>
        ))}
      </div>
      {(() => {
        const pips = total > 1
          ? (
              <div className="flex justify-center gap-1">
                {cards.map((card, cardIndex) => (
                  <button
                    key={card.id}
                    type="button"
                    aria-controls={stripId}
                    aria-label={`Show ${counter(cardIndex, total)}`}
                    aria-current={cardIndex === current ? 'true' : undefined}
                    // A 44px target around a small pip.
                    className="flex min-h-11 min-w-8 items-center justify-center"
                    onClick={() => go(cardIndex)}
                  >
                    <span className={`block h-1.5 transition-[width] duration-200 ${cardIndex === current ? 'w-6 bg-primary' : 'w-3 bg-base-300'}`} />
                  </button>
                ))}
              </div>
            )
          : null
        if (!compact)
          return pips ? <div className="px-4">{pips}</div> : null
        return (
          <div className="flex min-h-11 items-center justify-between gap-3 px-4">
            <p className="ld-label text-sm text-base-content/70" aria-live="polite" aria-atomic="true">{counter(current, total)}</p>
            {pips}
          </div>
        )
      })()}
      {/* Next is for a mouse or trackpad. On a touch screen the swipe and the pips do the job, so it is hidden. */}
      <div className={`flex items-center gap-3 px-4 ${footer ? '' : 'pointer-coarse:hidden'}`}>
        {total > 1
          ? (
              <button type="button" className="btn btn-outline ld-display min-h-11 shrink-0 pointer-coarse:hidden" aria-controls={stripId} onClick={() => go(current + 1, current === total - 1)}>
                {nextLabel}
              </button>
            )
          : null}
        {footer ? <div className="min-w-0 flex-1 text-base-content/70">{footer(current)}</div> : null}
      </div>
    </section>
  )
}
