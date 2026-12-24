import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'

export interface Choice { label: string, onPress: () => void }

/** What the panel says when a tide is over, or the game is paused: a heading, some words, one big button and the rest as links. */
export function EndPanel({ heading, children, main, others }: { heading: string, children?: ReactNode, main: Choice, others: readonly Choice[] }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  // A screen reader starts here, and so does the Tab key: one press from the button most people want.
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [])

  return (
    <div className="rise">
      <h2 ref={headingRef} tabIndex={-1} className="text-3xl outline-none">{heading}</h2>
      {children}
      <button type="button" className="btn btn-secondary mt-4 w-full" onClick={main.onPress}>{main.label}</button>
      <div className="mt-1.5 flex flex-wrap justify-around gap-x-2">
        {others.map(({ label, onPress }) => <button key={label} type="button" className="btn btn-link" onClick={onPress}>{label}</button>)}
      </div>
    </div>
  )
}
