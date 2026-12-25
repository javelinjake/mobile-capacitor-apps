import { useDialogFocus } from '@ld/react-utils'
import { useId, useRef } from 'react'
import { answerCounts, useCounts } from '@/lib/counts'
import { PrivacyLink } from './OutsideLinks'
import { useReachable } from './use-reachable'

/** The second time the game is opened, once: a plain yes or no, with nothing to nudge you either way. */
export function CountsQuestion() {
  return useCounts().isAsking ? <Question /> : null
}

const no = () => void answerCounts(false)

function Question() {
  const titleId = useId()
  const wordsId = useId()
  const dialog = useRef<HTMLDivElement>(null)
  useDialogFocus(true, dialog, no)
  useReachable(dialog)
  return (
    <div className="lf-question">
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={wordsId} tabIndex={-1} className="lf-question-card">
        <div className="lf-more overflow-y-auto overscroll-contain">
          <h2 id={titleId} className="text-3xl leading-none">Can we count a few things?</h2>
          <div id={wordsId} className="flex flex-col gap-2 text-lg">
            <p>Which part went in, on which day, and how long you’d played. It shows us where the game gets stuck.</p>
            {/* Everything else in `counts-list.ts`. Anything added to that list is added here. */}
            <p>Also plastics that didn’t suit, places you reach or buy, if you see or buy the ticket, how your days end, the kind of phone, and which settings you change, but not what to.</p>
            <p>No name, no account and no adverts. You can change your mind in Settings.</p>
          </div>
          <PrivacyLink />
        </div>
        {/* In sight however long the words are, so nobody has to go looking for the No. */}
        <div className="lf-foot grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-neutral" onClick={no}>No</button>
          <button type="button" className="btn btn-neutral" onClick={() => void answerCounts(true)}>Yes</button>
        </div>
      </div>
    </div>
  )
}
