import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'

/** A panel over the running game: how time away went, or coming out of the other side. */
export function CentrePanel({ id, title, children, actions }: { id: string, title: string, children: ReactNode, actions: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  // Read out from the top. Not the button: on a small phone it is below the fold, and focus would scroll past the words.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <section className="ld-pop absolute inset-x-3 top-1/2 z-20 mx-auto max-h-[calc(100%-var(--safe-top)-var(--safe-bottom)-1rem)] max-w-md -translate-y-1/2 overflow-y-auto" aria-labelledby={`${id}-title`} data-testid={id}>
      <div className="flex flex-col gap-3 rounded-3xl border-4 border-primary bg-base-100 p-4">
        <h2 ref={heading} id={`${id}-title`} tabIndex={-1} className="text-3xl font-extrabold leading-none outline-none">{title}</h2>
        {children}
        {actions}
      </div>
    </section>
  )
}

/** Numbers two to a row, each with what it counts. */
export function Figures({ figures }: { figures: readonly (readonly [label: string, value: string])[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {figures.map(([label, value]) => (
        <div key={label} className="rounded-xl bg-base-200 p-2">
          <dt className="text-base leading-tight text-base-content/75">{label}</dt>
          <dd className="dt-num text-2xl font-extrabold leading-tight">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
