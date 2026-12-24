import type { CSSProperties, ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useId, useRef } from 'react'

/**
 * A cream page over the village. It is drawn where it is used, not at the top of the document like the shared sheets: on
 * the handheld it is what the little screen shows, and the buttons round it stay in sight and keep working.
 */
export function Panel({ title, style, onClose, children, footer }: {
  title: string
  style: CSSProperties
  onClose: () => void
  children: ReactNode
  /** Stays put while the rest scrolls. */
  footer: ReactNode
}) {
  const titleId = useId()
  const dialog = useRef<HTMLElement>(null)
  useDialogFocus(true, dialog, onClose)
  return (
    <section
      ref={dialog}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="absolute z-30 flex flex-col overflow-hidden rounded-box bg-base-100 outline-none"
      style={style}
    >
      <div className="lf-more flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3.5 pt-3.5">
        <h1 id={titleId} className="text-3xl leading-none">{title}</h1>
        {children}
      </div>
      <div className="flex gap-2 px-3.5 pt-1 pb-3.5">{footer}</div>
    </section>
  )
}
