import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'

/** A panel in the middle of the running race: how something went, or where the team has got to. One button closes it. */
export function CentrePanel({ id, title, above, icon, action, onClose, children }: {
  id: string
  title: string
  /** A few small words over the title. */
  above?: string
  icon?: ReactNode
  action: string
  onClose: () => void
  children: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  // Read out from the top. Not the button: on a small phone it is below the fold, and focus would scroll past the words.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <section className="absolute inset-x-3 top-1/2 z-20 max-h-[calc(100%-var(--safe-top)-var(--safe-bottom)-1rem)] -translate-y-1/2 overflow-y-auto" aria-labelledby={`${id}-title`} data-testid={id}>
      <div className="sb-panel flex flex-col gap-3 bg-base-100 p-4">
        <div className="flex items-center gap-3">
          {icon}
          <div className="min-w-0">
            {above ? <p className="text-sm text-base-content/80">{above}</p> : null}
            <h2 ref={heading} id={`${id}-title`} tabIndex={-1} className="text-3xl font-bold leading-none outline-none">{title}</h2>
          </div>
        </div>
        {children}
        <button type="button" className="btn btn-primary sb-clip min-h-12 text-lg" onClick={onClose}>{action}</button>
      </div>
    </section>
  )
}

/** Numbers two to a row, each with what it counts. */
export function Figures({ figures }: { figures: readonly (readonly [label: string, value: string])[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {figures.map(([label, value]) => (
        <div key={label} className="border border-keyline/60 p-2">
          <dt className="text-xs text-base-content/70">{label}</dt>
          <dd className="sb-num text-lg">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
