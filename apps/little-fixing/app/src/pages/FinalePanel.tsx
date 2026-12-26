import type { KeyboardEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import { villageCalled, villageStories } from '@ld/little-fixing-core'
import { useDialogFocus } from '@ld/react-utils'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FilmPicture } from '@/components/Film'
import { finaleFilm } from '@/features/finale/film'
import { finales } from '@/features/finale/villages'
import { sound } from '@/lib/sound'
import { useCalm } from '@/lib/use-calm'
import { portraitUrl } from '@/world/art/people'

/** A tap meant for the words should not land on the button that comes after them. */
const BUTTON_AFTER = 1200

/** The whole of a village, when the last thing in it is mended. Nothing here is on a clock: the words wait for you. */
export function FinalePanel({ page: { village }, shown: { save }, play }: PageProps<'finale'>) {
  const dialog = useRef<HTMLElement>(null)
  const isCalm = useCalm()
  const [index, setIndex] = useState(0)
  const [isOver, setOver] = useState(false)
  const lines = villageStories[village].finale
  const finale = finales[village]
  // As it was when the page opened, so nothing is set up twice.
  const [then] = useState(save)
  const createFilm = useMemo(() => finaleFilm(finale, lines, then), [finale, lines, then])
  useDialogFocus(true, dialog, () => isOver && play.closePage())

  const line = lines[index]!
  const isLast = index === lines.length - 1
  const next = () => setIndex(now => Math.min(lines.length - 1, now + 1))

  useEffect(() => {
    const { shot, who, words } = lines[index]!
    const heard = finale.heard[shot]
    if (heard)
      sound.play(heard)
    if (who)
      sound.speak(who, words)
  }, [finale, lines, index])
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
      play.closePage()
    else
      next()
  }

  return (
    <section ref={dialog} role="dialog" aria-modal="true" aria-label={villageCalled(village).name} tabIndex={-1} className="lf-page lf-ending absolute inset-0 z-30 overflow-hidden outline-none" onPointerDown={next} onKeyDown={onKeyDown}>
      <FilmPicture shot={index} isCalm={isCalm} label={finale.seen[line.shot]!} createFilm={createFilm} most={finale.most} />
      <div className="lf-ending-words" role="status">
        <div key={index} className="lf-speech lf-ending-speech text-2xl">
          {line.who ? <img src={portraitUrl(line.who)} alt="" width={42} height={54} /> : null}
          <div className="min-w-0 flex-1">
            {line.who ? <p className="text-xl leading-6 text-speaker">{line.who}</p> : null}
            <p>
              {line.words}
              {isLast ? null : <span className="lf-badge ml-2 size-5 align-middle text-base" aria-hidden="true">A</span>}
            </p>
          </div>
        </div>
      </div>
      {isOver ? <button type="button" className="btn btn-accent lf-big lf-ending-on" autoFocus onClick={play.closePage}>{finale.over}</button> : null}
    </section>
  )
}
