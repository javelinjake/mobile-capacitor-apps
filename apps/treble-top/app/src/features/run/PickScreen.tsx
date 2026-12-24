import type { DartsId, Game, MatId } from '@ld/treble-top-core'
import { matById, sayMat, sayNext, sayWon } from '@ld/treble-top-core'
import { BeerMat } from '@/components/art/BeerMat'
import { Screen } from '@/components/Screen'
import { BoardBehind } from './BoardBehind'

/** A match won: take a beer mat. One tap and it’s yours. */
export function PickScreen({ game, set, onPick, onLeave }: { game: Game, set: DartsId, onPick: (mat: MatId) => void, onLeave: () => void }) {
  const { run, match, offer } = game
  return (
    <Screen onBack={onLeave} insetBottom={false}>
      <BoardBehind run={run} match={match} set={set} />
      <main data-theme="card" className="rising relative flex max-h-[78%] shrink-0 flex-col overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-base-100 px-5 pt-6 text-base-content" style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>
        <h1 className="big-words text-[1.5625rem]">{sayWon(match)}</h1>
        <p className="mt-1 text-lg">{`${match.score} of ${match.target}. Take one beer mat with you.`}</p>
        <ul className="mt-4 flex flex-col gap-3 short:gap-2">
          {offer.map(id => (
            <li key={id}>
              <button
                type="button"
                className="flex min-h-[6.5rem] w-full items-center gap-4 rounded-box border-2 border-card-edge bg-white px-4 py-3 text-left short:min-h-[5.25rem] short:py-2"
                onClick={() => onPick(id)}
              >
                <BeerMat mat={id} className="h-[4.5rem] w-[4.5rem] short:h-14 short:w-14" />
                <span>
                  <span className="block text-[1.3125rem] font-bold leading-tight">{matById(id).name}</span>
                  <span className="mt-1 block text-[1.0625rem] leading-snug">{sayMat(id, run.mats)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[1.0625rem] font-semibold short:mt-3">{sayNext(game)}</p>
      </main>
    </Screen>
  )
}
