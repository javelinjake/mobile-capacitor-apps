import type { Thrown } from './use-throws'
import { sayHit, saySpoken, sayWeight } from '@ld/treble-top-core'

/** What the last dart came to, and how it left the hand. It keeps its room when there is nothing to say. */
export function LastDart({ thrown, idle }: { thrown: Thrown | null, idle: string }) {
  return (
    <div className="h-[3.75rem] px-5 text-center short:h-[3.25rem]">
      {thrown
        ? (
            <>
              <p className="big-words truncate text-[1.5625rem] text-gold short:text-[1.375rem]" aria-hidden="true">{sayHit(thrown.hit)}</p>
              <p className="mt-0.5 text-[1.0625rem] font-semibold" aria-hidden="true">{sayWeight(thrown.weight)}</p>
            </>
          )
        : <p className="pt-2 text-lg font-semibold">{idle}</p>}
      <p className="sr-only" role="status">{thrown ? `${saySpoken(thrown.hit, thrown.game.match)} ${sayWeight(thrown.weight)}.` : ''}</p>
    </div>
  )
}
