import type { ReactNode } from 'react'

/** The heading of a step of the ending. The steps change by themselves, so a screen reader is taken to each new one. */
export function Heading({ children, className }: { children: ReactNode, className: string }) {
  return <h1 ref={heading => heading?.focus({ preventScroll: true })} tabIndex={-1} className={`outline-none ${className}`}>{children}</h1>
}
