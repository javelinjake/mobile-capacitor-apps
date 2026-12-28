import type { LatePiece } from '@ld/pwa/late-piece'
import { useNativeFeel } from '@ld/native/react'
import { GameName } from '@/components/GameName'
import { haptics } from '@/lib/feedback'
import { hadF } from '@/lib/the-f'

/** Said the first time the village does not come, and then every time after that. */
const NOT_HERE = 'The village hasn’t turned up. It might be the signal. Nothing’s lost.'
const STILL_NOT = 'Still no sign of it. It only needs a signal this once, and then it plays anywhere.'

/**
 * The title page with no picture yet: its name is where the title's own will be, so nothing moves when that arrives.
 * `index.html` has the same thing in it, for the moment before there is any JavaScript. It has to be small, so nothing here
 * can come from the game: no rules, no words from the village and no art.
 */
export function FirstScreen({ state, misses, tryAgain }: Pick<LatePiece<unknown>, 'state' | 'misses' | 'tryAgain'>) {
  useNativeFeel(haptics)
  // `index.html` may have said so already, while this was on its way. Then it stays said, and is not read out twice.
  const isSlow = state === 'slow' || (state === 'coming' && 'slow' in document.body.dataset)
  const isMissing = state === 'missing' || state === 'trying'
  return (
    // Not `aria-busy`, which would keep a screen reader from saying any of this.
    <main className="lf-all fixed inset-0 bg-neutral">
      <div className="lf-page lf-title absolute inset-0 overflow-hidden">
        <div className="lf-title-words">
          <GameName hasF={hadF()} />
          <div className="lf-title-buttons lf-title-wait">
            {/* Here before it says anything, or a screen reader would not hear it change. */}
            <p role="status">{isSlow ? 'Still printing the village…' : null}</p>
            {isMissing
              ? (
                  <>
                    <p key={misses} role="alert">{misses === 0 ? NOT_HERE : STILL_NOT}</p>
                    {/* Never `disabled`, which would drop the focus of anybody who pressed it from a keyboard. */}
                    <button type="button" className="btn btn-accent lf-big" aria-disabled={state === 'trying'} onClick={tryAgain}>
                      {state === 'trying' ? 'Having a look…' : 'Try again'}
                    </button>
                  </>
                )
              : null}
          </div>
        </div>
      </div>
    </main>
  )
}
