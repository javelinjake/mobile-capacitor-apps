import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useId, useRef } from 'react'
import { RoomFor } from './RoomFor'
import { useKeptPlace } from './use-kept-place'

const points = (room: string | number = 0) => typeof room === 'number' ? `${room}px` : room

/**
 * A page with something on the green mat, which takes the whole screen: the picture, and the choices under it, or beside it
 * when the page is wider than it is high. Measuring and everything at the bench are laid out by this, so going from one to
 * the next only changes what is on the mat.
 */
export function MatPage({ title, part = '', beside, picture, saying, longest, sayingId, style, isCalm, onClose, onKeyDown, onKeyUp, children, foot }: {
  title: string
  /** Which part of it this is, when it turns into another under the same title. */
  part?: string
  /** Something short that is always in sight, at the other end of the title’s line. */
  beside?: ReactNode
  /** It fills the mat. */
  picture: ReactNode
  /** What the page has to say now. Read out whenever it changes. */
  saying: string
  /** The longest thing it will ever say, or all of them. That much room is kept for it, so the picture never changes size. */
  longest: string | readonly string[]
  /** For something on the page that `saying` describes. */
  sayingId?: string
  style: CSSProperties
  isCalm: boolean
  onClose: () => void
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
  onKeyUp?: (event: KeyboardEvent<HTMLElement>) => void
  children?: ReactNode
  /** The buttons, which stay put while the rest scrolls. */
  foot: ReactNode
}) {
  const titleId = useId()
  const dialog = useRef<HTMLElement>(null)
  useDialogFocus(true, dialog, onClose)
  useKeptPlace(dialog, `${title}/${part}`)
  return (
    <section
      ref={dialog}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-calm={isCalm || undefined}
      className="lf-page lf-matted absolute z-30 overflow-hidden rounded-box bg-base-100 outline-none"
      style={style}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
    >
      <div className="lf-halves" style={{ '--lf-left': points(style.paddingLeft), '--lf-bottom': points(style.paddingBottom) } as CSSProperties}>
        <div className="lf-mat">{picture}</div>
        <div className="lf-choices flex min-h-0 min-w-0 flex-col">
          <div className="lf-more min-h-0 overflow-y-auto overscroll-contain">
            {beside
              ? (
                  <div className="flex items-baseline justify-between gap-2">
                    <h1 id={titleId} className="min-w-0 text-3xl leading-none">{title}</h1>
                    {beside}
                  </div>
                )
              : <h1 id={titleId} className="text-3xl leading-none">{title}</h1>}
            <RoomFor className="text-lg" longest={longest}><p id={sayingId} role="status">{saying}</p></RoomFor>
            {children}
          </div>
          <div className="lf-foot mt-auto flex gap-2">{foot}</div>
        </div>
      </div>
    </section>
  )
}
