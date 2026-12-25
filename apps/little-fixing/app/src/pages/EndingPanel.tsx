import type { KeyboardEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import { theLight } from '@ld/little-fixing-core'
import { useDialogFocus } from '@ld/react-utils'
import { useEffect, useRef, useState } from 'react'
import { EndingPicture } from '@/features/ending/EndingPicture'
import { LENS_SECONDS, SHOT } from '@/features/ending/shots'
import { useCalm } from '@/lib/use-calm'
import { portraitUrl } from '@/world/art/people'

/** What is in the picture, for anybody who cannot see it. The words say the rest. */
const SEEN = [
  'The great lens at the top of the lighthouse, in the dark. The lamp behind it is coming up.',
  'The lighthouse at night, lit for the first time in years.',
  'The village at night with the light going over it: the harbour, the pier, the allotments, and your house with one window lit.',
  'The harbour at night. The red boat is leaving with its lamp lit, and there are lights along the horizon.',
  'Len, Bex, you and Ida at the rail at the top of the lighthouse, with the lamp behind you.',
]
const LAST = theLight.length
/** A tap meant for the words should not land on the button that comes after them. */
const BUTTON_AFTER = 1200

/** The light comes back on. Nothing here is on a clock but the lamp: the words wait for you. */
export function EndingPanel({ play }: PageProps<'ending'>) {
  const dialog = useRef<HTMLElement>(null)
  const isCalm = useCalm()
  const [shot, setShot] = useState<number>(SHOT.lens)
  const [isOver, setOver] = useState(false)
  useDialogFocus(true, dialog, () => isOver && play.closePage())

  const next = () => setShot(now => Math.min(LAST, now + 1))
  useEffect(() => {
    if (shot !== SHOT.lens && shot !== LAST)
      return
    const wait = shot === SHOT.lens
      ? setTimeout(() => setShot(now => Math.max(now, 1)), LENS_SECONDS * 1000)
      : setTimeout(() => setOver(true), BUTTON_AFTER)
    return () => clearTimeout(wait)
  }, [shot])

  function onKeyDown(event: KeyboardEvent) {
    const isGoingOn = event.key === 'Enter' || event.key === ' ' || event.key.toLowerCase() === 'z'
    if (!isGoingOn || event.repeat)
      return
    event.preventDefault()
    event.stopPropagation()
    // The same key that got you here takes you down.
    if (isOver)
      play.closePage()
    else
      next()
  }

  const line = shot > SHOT.lens ? theLight[shot - 1]! : null
  return (
    <section ref={dialog} role="dialog" aria-modal="true" aria-label="The light" tabIndex={-1} className="lf-page lf-ending absolute inset-0 z-30 overflow-hidden outline-none" onPointerDown={next} onKeyDown={onKeyDown}>
      <EndingPicture shot={shot} isCalm={isCalm} label={SEEN[Math.min(shot, SEEN.length - 1)]!} />
      <div className="lf-ending-words" role="status">
        {line
          ? (
              <div className="lf-speech lf-ending-speech text-2xl">
                {line.who ? <img src={portraitUrl(line.who)} alt="" width={42} height={54} /> : null}
                <div className="min-w-0 flex-1">
                  {line.who ? <p className="text-xl leading-6 text-speaker">{line.who}</p> : null}
                  <p>
                    {line.words}
                    {shot < LAST ? <span className="lf-badge ml-2 size-5 align-middle text-base" aria-hidden="true">A</span> : null}
                  </p>
                </div>
              </div>
            )
          : null}
      </div>
      {isOver ? <button type="button" className="btn btn-accent lf-big lf-ending-on" autoFocus onClick={play.closePage}>Down to the tram</button> : null}
    </section>
  )
}
