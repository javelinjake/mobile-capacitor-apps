import type { ReactNode } from 'react'

/** A package's group of samples, with its import path as the heading. */
export function PackageSection({ id, title, children }: { id: string, title: string, children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-6">
      <h2 id={`${id}-title`} className="border-b-2 border-base-300 pb-2 font-mono text-xl">{title}</h2>
      {children}
    </section>
  )
}

/** One component (or a few related ones) with a note on what to look for. */
export function Sample({ name, note, children }: { name: string, note?: string, children?: ReactNode }) {
  return (
    <article className="flex flex-col gap-3">
      <header>
        <h3 className="font-mono text-sm font-semibold">{name}</h3>
        {note ? <p className="text-sm text-base-content/70">{note}</p> : null}
      </header>
      {children ? <div className="flex flex-col gap-3">{children}</div> : null}
    </article>
  )
}
