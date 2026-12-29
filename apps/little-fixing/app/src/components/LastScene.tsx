import type { Line } from '@ld/little-fixing-core'
import type { KeyboardEvent, ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useEffect, useRef, useState } from 'react'
import { portraitUrl } from '@/world/art/people'

/** A tap meant for the words should not land on the button that comes after them. */
const BUTTON_AFTER = 1200

/**
 * The end of something: a picture over the whole screen, with the words along the bottom of it. The words wait for you, and
 * a tap or a key goes on to the next. After the last of them there is one button, and the same key that got you here
 * presses it.
 */
export function LastScene({ name, picture, line, comesInAs, isLast, over, onNext, onClose }: {
  name: string
  picture: ReactNode
  /** Null while there is only something to see. */
  line: Line | null
  /** The words come in afresh when this changes. Without it they change where they are. */
  comesInAs?: number
  isLast: boolean
  /** What the button says. */
  over: string
  onNext: () => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLElement>(null)
  const [isOver, setOver] = useState(false)
  useDialogFocus(true, dialog, () => isOver && onClose())
  useEffect(() => {
    if (!isLast)
      return
    const wait = setTimeout(() => setOver(true), BUTTON_AFTER)
    return () => clearTimeout(wait)
  }, [isLast])

  function onKeyDown(event: KeyboardEvent) {
    const isGoingOn = event.key === 'Enter' || event.key === ' ' || event.key.toLowerCase() === 'z'
    if (!isGoingOn || event.repeat)
      return
    event.preventDefault()
    event.stopPropagation()
    if (isOver)
      onClose()
    else
      onNext()
  }

  return (
    <section ref={dialog} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} className="lf-page lf-ending absolute inset-0 z-30 overflow-hidden outline-none" onPointerDown={onNext} onKeyDown={onKeyDown}>
      {picture}
      <div className="lf-ending-words" role="status">
        {line
          ? (
              <div key={comesInAs} className="lf-speech lf-ending-speech text-2xl">
                {line.who ? <img src={portraitUrl(line.who)} alt="" width={42} height={54} /> : null}
                <div className="min-w-0 flex-1">
                  {line.who ? <p className="text-xl leading-6 text-speaker">{line.who}</p> : null}
                  <p>
                    {line.words}
                    {isLast ? null : <span className="lf-badge ml-2 size-5 align-middle text-base" aria-hidden="true">A</span>}
                  </p>
                </div>
              </div>
            )
          : null}
      </div>
      {isOver ? <button type="button" className="btn btn-accent lf-big lf-ending-on" autoFocus onClick={onClose}>{over}</button> : null}
    </section>
  )
}
