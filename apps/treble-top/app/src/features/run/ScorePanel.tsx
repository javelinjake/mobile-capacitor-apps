import type { Match } from '@ld/treble-top-core'
import { sayDartsLeft } from '@ld/treble-top-core'
import { DartPips } from '@/components/art/Dart'

/** The score, and what is left to get it with. */
export function ScorePanel({ match }: { match: Match }) {
  return (
    <section aria-label="Score" className="mx-5 flex h-[5.75rem] shrink-0 items-center justify-between rounded-field bg-panel px-[1.125rem] short:h-[4.5rem]">
      <div>
        <p className="big-words ld-tabular text-[2.625rem] leading-none text-gold short:text-[2rem]">{match.score}</p>
        <p className="mt-1 text-base font-semibold short:mt-0">{`of ${match.target} to win`}</p>
      </div>
      <div className="flex flex-col items-end">
        <DartPips count={match.dartsLeft} />
        <p className="mt-0.5 text-base font-semibold short:-mt-1">{sayDartsLeft(match.dartsLeft)}</p>
      </div>
    </section>
  )
}
