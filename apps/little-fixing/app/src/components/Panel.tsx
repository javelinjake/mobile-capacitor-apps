import type { CSSProperties, ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useId, useRef } from 'react'

/**
 * A cream page over the village. It is drawn where it is used, not at the top of the document like the shared sheets: on
 * the handheld it is what the little screen shows, and the buttons round it stay in sight and keep working.
 */
export function Panel({ title, beside, style, onClose, children, footer }: {
  title: string
  /** A few words at the other end of the title’s line, or a small button. */
  beside?: ReactNode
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
      className="lf-page absolute z-30 flex flex-col overflow-hidden rounded-box bg-base-100 outline-none"
      style={{ ...style, '--bleed-right': `${Number(style.paddingRight ?? 0)}px` } as CSSProperties}
    >
      <div className="lf-more min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* The title goes on two lines before what is beside it goes under it, and that before a long word is cut off. */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-2.5">
          <h1 id={titleId} className="min-w-min flex-1 text-3xl leading-none">{title}</h1>
          {typeof beside === 'string' ? <p className="text-primary">{beside}</p> : beside}
        </div>
        {children}
      </div>
      <div className="lf-foot flex gap-2">{footer}</div>
    </section>
  )
}
