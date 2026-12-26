import type { PageProps } from '@/components/page-props'
import type { Found } from '@/game/game'
import { dayAndMonth, dayInWords, isDone, village } from '@ld/little-fixing-core'
import { useDialogFocus } from '@ld/react-utils'
import { ConfirmDialog } from '@ld/ui'
import { useCallback, useId, useRef, useState } from 'react'
import { Painting } from '@/features/phone/Painting'
import { startOver } from '@/features/phone/start-over'
import { useGame } from '@/game/game'
import { wearing } from '@/world/art/kit/months'
import { paintTitle } from '@/world/art/scenes/title'
import { dressOf } from '@/world/dress'

/** What went wrong with the village that was here, said once and plainly. */
const NOTES: Partial<Record<Found, string>> = {
  corrupt: 'Your village couldn’t be read. A copy of it has been kept, and this is a new game.',
  future: 'A newer version of the game made this village. Update the game to carry on. Nothing has been written over, so today won’t be kept.',
}

/** Straight back in. The F is missing until you have printed it, and the lighthouse is dark until you have finished. */
export function TitlePanel({ shown: { save }, play }: PageProps<'title'>) {
  const found = useGame()?.found
  const titleId = useId()
  const dialog = useRef<HTMLElement>(null)
  const [isAsking, setAsking] = useState(false)
  // There is nothing under it to close to.
  useDialogFocus(true, dialog, () => {})

  const isLit = isDone(village, save, 'lens-gear')
  // It is the same month out there as it is in the village.
  const paint = useCallback((width: number, height: number) => wearing(dressOf('street', save), () => paintTitle(width, height, { isLit })), [isLit, save])
  const isNewer = found === 'future'
  const isBegun = save.day > 1 || save.seen.length > 0
  const note = found && NOTES[found]

  return (
    <section ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="lf-page lf-title absolute inset-0 z-30 overflow-hidden outline-none">
      <Painting
        paint={paint}
        label={`You and a cat look out over a seaside village at sunset. The lighthouse is ${isLit ? 'lit' : 'dark'}.`}
        className="absolute inset-0"
      />
      <div className="lf-title-words">
        <Name id={titleId} hasF={isDone(village, save, 'missing-f')} />
        {note ? <p className="lf-title-note">{note}</p> : null}
        <div className="lf-title-buttons">
          <button type="button" className="btn btn-accent lf-big" data-autofocus data-main onClick={play.begin}>
            {isBegun
              ? (
                  <span>
                    {'Carry on: '}
                    <span className="whitespace-nowrap">{dayAndMonth(save.day)}</span>
                  </span>
                )
              : isNewer ? 'Look round' : 'Start'}
          </button>
          {isBegun || isNewer ? <button type="button" className="btn btn-neutral lf-big" onClick={() => setAsking(true)}>New game</button> : null}
          <button type="button" className="btn btn-neutral lf-big" onClick={() => play.open({ kind: 'settings' })}>Settings</button>
        </div>
      </div>
      <ConfirmDialog
        open={isAsking}
        title="Start a new game?"
        body={`It goes back to the first morning, and ${isNewer ? 'the village from the newer version' : `your village as it is, on ${dayInWords(save.day, save.day)},`} is gone for good.${save.hasTicket ? ' You keep your ticket.' : ''}`}
        confirmLabel="New game"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          void startOver(save)
        }}
      />
    </section>
  )
}

/** "Little Fixing", with a hole the shape of an F until you have fitted it. */
function Name({ id, hasF }: { id: string, hasF: boolean }) {
  return (
    <h1 id={id} aria-label={hasF ? 'Little Fixing' : 'Little Fixing, with the F missing'} className="lf-title-name">
      <span>Little</span>
      {' '}
      <span>
        <span className={hasF ? undefined : 'lf-title-socket'}>F</span>
        ixing
      </span>
    </h1>
  )
}
