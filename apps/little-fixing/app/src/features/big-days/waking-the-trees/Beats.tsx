import type { wakingGame } from '@ld/little-fixing-core'
import { inKnocks, WHICH } from './words'

type Beat = wakingGame.Beat

/** A beat, written down: a dot for each knock, and a space for each wait. */
export function Dots({ beat }: { beat: Beat }) {
  return (
    <span className="lf-beat" aria-hidden="true">
      <i />
      {/* eslint-disable-next-line react/no-array-index-key -- knocks have no names, and never change places */}
      {beat.map((gap, index) => <i key={index} data-wait={gap === 2 || undefined} />)}
    </span>
  )
}

/** The three it could have been. One that you have been told it was not is crossed off. */
export function Beats({ choices, struck, picked, onChoose }: { choices: readonly Beat[], struck: readonly Beat[], picked: string | null, onChoose: (beat: Beat) => void }) {
  return (
    <div role="group" aria-label={WHICH} className="lf-ways lf-ways-three">
      {choices.map((beat, index) => {
        const isPicked = picked === `beat-${index}`
        return (
          <button key={beat.join('')} type="button" id={`lf-way-beat-${index}`} aria-label={inKnocks(beat)} disabled={struck.includes(beat)} data-main={isPicked || undefined} data-picked={isPicked || undefined} className="lf-way lf-beat-way" onClick={() => onChoose(beat)}>
            <Dots beat={beat} />
          </button>
        )
      })}
    </div>
  )
}
