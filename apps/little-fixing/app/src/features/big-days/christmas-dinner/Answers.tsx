import type { christmasGame } from '@ld/little-fixing-core'
import { RoomFor } from '@/components/RoomFor'
import { answerWords, LONGEST_ANSWER } from './words'

/**
 * The three ways the joke might finish, and when there is no joke, how it is going. They have the same place, and it is
 * always as big as the answers are, so that the picture stays the size it is from one cracker to the next.
 */
export function Answers({ cracker: { joke, endings }, said, isAsked, picked, tally, onAnswer }: {
  cracker: christmasGame.Cracker
  /** What you said to this one, once you have. */
  said: christmasGame.Ending | null
  /** It has been read out, and everybody is looking at you. */
  isAsked: boolean
  picked: number
  tally: readonly string[]
  onAnswer: (ending: christmasGame.Ending) => void
}) {
  const areShown = isAsked || said !== null
  return (
    <div className="grid [&>*]:[grid-area:1/1]">
      <div role="group" aria-label="How does it finish?" className={`lf-ways grid-cols-1 ${areShown ? '' : 'invisible'}`} inert={!isAsked || undefined}>
        {endings.map((ending, index) => (
          <button
            key={ending}
            id={`lf-way-answer-${index}`}
            type="button"
            data-main={(isAsked && picked === index) || undefined}
            data-picked={(isAsked && picked === index) || undefined}
            aria-pressed={said === ending}
            className={`lf-way justify-between text-left ${said === ending ? 'bg-neutral text-neutral-content' : ''}`}
            onClick={() => onAnswer(ending)}
          >
            <RoomFor longest={LONGEST_ANSWER} className="min-w-0 flex-1"><span>{answerWords(joke, ending)}</span></RoomFor>
            {said === ending && <span aria-hidden="true" className="text-xl leading-none">✓</span>}
          </button>
        ))}
      </div>
      {!areShown && (
        <div className="self-start text-base">
          {tally.map(line => <p key={line} className="leading-snug">{line}</p>)}
        </div>
      )}
    </div>
  )
}
