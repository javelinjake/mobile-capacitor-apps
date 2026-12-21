export interface CelebrationContent {
  title: string
  detail: string
}

/** A few words across the race when something big happens. Never in the way: touches pass through and it goes by itself. */
export function Celebration({ content, top }: { content: CelebrationContent & { serial: number } | null, top: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 z-10 flex justify-center px-4" style={{ top }} aria-live="polite" data-testid="celebration">
      {content
        ? (
            <div key={content.serial} className="sb-celebrate sb-clip bg-primary px-5 py-2 text-center text-primary-content">
              <p className="text-3xl font-bold uppercase leading-none">{content.title}</p>
              <p className="mt-1 text-sm leading-tight">{content.detail}</p>
            </div>
          )
        : null}
    </div>
  )
}
