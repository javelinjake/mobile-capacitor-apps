import type { CSSProperties, ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useEffect, useId, useRef } from 'react'

const points = (length: CSSProperties['paddingLeft']) => typeof length === 'number' ? `${length}px` : '0px'

/**
 * A page with a picture on it, above the words or beside them, whichever there is room for. `Panel` with a picture: the
 * words scroll, and what is in the foot stays put.
 */
export function PicturePage({ title, over, beside, isSpoken = false, picture, name, style, onClose, note, children, footer }: {
  title: string
  /** A small line above the title: who is speaking, and how far along you are. */
  over?: { left: string, right: string }
  /** A few words at the other end of the title’s line. */
  beside?: string
  /** The words change while the page is open, so a screen reader reads them out again. */
  isSpoken?: boolean
  picture: ReactNode
  /** Said just above the buttons: why the main one is no use at the moment. */
  note?: string | null
  /** Which picture, for its own sizes in `board.css` and `sorting.css`. */
  name: 'pegs' | 'bedroom' | 'stall' | 'finds'
  style: CSSProperties
  onClose: () => void
  children: ReactNode
  footer: ReactNode
}) {
  const titleId = useId()
  const dialog = useRef<HTMLElement>(null)
  useDialogFocus(true, dialog, onClose)
  // The button you pressed can go with the words it answered. Whoever is not using a finger carries on from the page.
  useEffect(() => {
    if (document.activeElement === document.body)
      dialog.current?.focus({ preventScroll: true })
  }, [title])
  // Sideways the page keeps its words out from under the camera. The picture is happy to be under it.
  const bleed = { '--bleed-left': points(style.paddingLeft), '--bleed-bottom': points(style.paddingBottom) } as CSSProperties
  return (
    <section
      ref={dialog}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="lf-page absolute z-30 overflow-hidden rounded-box bg-base-100 outline-none"
      style={{ ...style, ...bleed }}
    >
      <div className={`lf-pictured lf-pictured-${name}`}>
        <div className="lf-picture">{picture}</div>
        <div className="lf-pictured-words flex min-h-0 min-w-0 flex-col">
          <div className="lf-more min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-live={isSpoken ? 'polite' : undefined}>
            {over
              ? (
                  <p className="flex justify-between gap-2 text-primary">
                    <span>{over.left}</span>
                    <span className="shrink-0">{over.right}</span>
                  </p>
                )
              : null}
            <div className="flex items-baseline justify-between gap-2">
              <h1 id={titleId} className="text-3xl leading-none">{title}</h1>
              {beside ? <p className="shrink-0 text-lg text-primary">{beside}</p> : null}
            </div>
            {children}
          </div>
          <div className="lf-foot flex flex-wrap gap-2">
            {note ? <p className="w-full">{note}</p> : null}
            {footer}
          </div>
        </div>
      </div>
    </section>
  )
}
