import type { Rng } from '@ld/utils/random/rng'
import type { Point } from '../board/types'
import type { MatId } from '../mats/types'
import type { Game } from '../run/game'
import type { Shelf } from '../run/run'
import type { Match, Run } from '../run/types'
import type { Picker, Player } from './players'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { isOver, matchesWon, newGame, pickMat, stepUp, throwInto } from '../run/game'
import { newMatch } from '../run/match'
import { newRun } from '../run/run'
import { scoreDart } from '../run/score-dart'
import { whereItLands } from '../run/throw-dart'
import { flickOf, shortlist, whereToAim } from './players'

/** Throws until the match is over. */
export function playMatch(player: Player, run: Run, from: Match, rng: Rng, onThrow: (spot: Point) => void = () => undefined): Match {
  const favourites = shortlist(player, run, from, rng)
  let match = from
  while (!match.over) {
    const aim = whereToAim(player, run, match, favourites, rng)
    const spot = whereItLands(run, match, aim, flickOf(player, rng), rng.next)
    onThrow(spot)
    match = scoreDart(run, match, spot).match
  }
  return match
}

/** Plays a whole run, holding these mats from the start, and says how many matches were won. */
export function playRun(player: Player, pick: Picker, seed: number, { shelf = 'all', mats = [] }: { shelf?: Shelf, mats?: readonly MatId[] } = {}): number {
  const rng = createRng(hashSeed('player', player.name, seed))
  const run: Run = { ...newRun(seed), mats }
  let game: Game = { ...newGame(seed, shelf), run, match: newMatch(run) }
  while (!isOver(game)) {
    game = game.stage === 'picking' ? pickMat(game, pick(game, rng)) : stepUp(game)
    if (game.stage === 'throwing') {
      playMatch(player, game.run, game.match, rng, (spot) => {
        game = throwInto(game, spot)!.game
      })
    }
  }
  return matchesWon(game)
}
