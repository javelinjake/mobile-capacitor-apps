import type { ReactNode, Ref } from 'react'

/** The white panel at the bottom of a field, with its words in the middle of a big screen and its colour right across. */
export function Panel({ children, className = '', ref }: { children: ReactNode, className?: string, ref?: Ref<HTMLElement> }) {
  return (
    <section ref={ref} className={`absolute inset-x-0 bottom-0 z-10 flex max-h-full flex-col rounded-t-[1.875rem] bg-base-100 ${className}`} style={{ paddingBottom: 'var(--safe-bottom)' }}>
      <div className="mx-auto flex min-h-0 w-full max-w-[34rem] flex-1 flex-col px-[1.125rem]">{children}</div>
    </section>
  )
}
