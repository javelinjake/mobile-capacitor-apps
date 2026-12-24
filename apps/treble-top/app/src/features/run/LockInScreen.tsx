import type { DartsId, Game } from '@ld/treble-top-core'
import { sayShort, sayTarget } from '@ld/treble-top-core'
import { BeerMat } from '@/components/art/BeerMat'
import { Screen } from '@/components/Screen'
import { BoardBehind } from './BoardBehind'

/** Lost, but holding a Lock-in: the same match again, once. */
export function LockInScreen({ game, set, onStepUp, onLeave }: { game: Game, set: DartsId, onStepUp: () => void, onLeave: () => void }) {
  const { run, match } = game
  return (
    <Screen onBack={onLeave} insetBottom={false}>
      <BoardBehind run={run} match={match} set={set} />
      <main data-theme="card" className="rising relative shrink-0 rounded-t-[1.75rem] bg-base-100 px-5 pt-6 text-base-content" style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.5rem)' }}>
        <div className="flex items-center gap-4">
          <BeerMat mat="lock" className="h-[4.5rem] w-[4.5rem]" />
          <div>
            <h1 className="big-words text-[1.5625rem]">It’s a lock-in</h1>
            <p className="mt-1 text-lg">{`${match.score} of ${match.target}. ${sayShort(match)}`}</p>
          </div>
        </div>
        <p className="mt-4 text-lg">{`The doors are shut and nobody saw. Play that one again: ${sayTarget(run)}.`}</p>
        <button type="button" className="btn btn-primary btn-main mt-5 w-full" onClick={onStepUp}>Step up again</button>
      </main>
    </Screen>
  )
}
