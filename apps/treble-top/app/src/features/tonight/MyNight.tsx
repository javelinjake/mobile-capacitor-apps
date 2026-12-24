import type { Game } from '@ld/treble-top-core'
import { MATCHES_IN_A_RUN, resultOf, sayNight } from '@ld/treble-top-core'

/** How far this player got, for somebody whose score isn’t on a table to be seen there. */
export function MyNight({ game }: { game: Game }) {
  const result = resultOf(game)
  const said = sayNight(result, game.run.landlords)
  return (
    <section aria-label="Your score" className="flex items-baseline justify-between gap-3">
      <h2 className="big-words shrink-0 text-[1.375rem]">{`${result.matchesWon} of ${MATCHES_IN_A_RUN}`}</h2>
      <p className="text-right text-[1.0625rem] font-semibold">{result.matchesWon >= MATCHES_IN_A_RUN ? `You won it in ${said}` : `You ${said}`}</p>
    </section>
  )
}
