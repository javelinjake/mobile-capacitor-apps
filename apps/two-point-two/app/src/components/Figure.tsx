import type { Ref } from 'react'

/**
 * A time in a column of them. The font’s own digits are different widths, so each is given a slot of its own, or the points
 * would not line up. One on its own does without: `figure` is its class.
 */
export function Figure({ children, className = '' }: { children: string, className?: string }) {
  return (
    <span className={`figure ${className}`}>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">{[...children].map((letter, index) => <span key={index} className={letter === '.' ? 'slot-point' : 'slot'}>{letter}</span>)}</span>
    </span>
  )
}

/** Slots for a running clock, which is written straight into the page every frame: see `writeClock`. */
export function ClockFace({ ref, className = '' }: { ref: Ref<HTMLSpanElement>, className?: string }) {
  return (
    <span ref={ref} aria-hidden="true" className={`figure ${className}`}>
      {['', '0', '.', '0', '0', '0'].map((letter, index) => <span key={index} className={letter === '.' ? 'slot-point' : letter ? 'slot' : ''}>{letter}</span>)}
    </span>
  )
}
