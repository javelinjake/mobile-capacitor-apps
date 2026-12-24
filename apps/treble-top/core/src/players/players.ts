import type { Rng } from '@ld/utils/random/rng'
import type { Point } from '../board/types'
import type { MatId } from '../mats/types'
import type { Game } from '../run/game'
import type { Match, Run } from '../run/types'
import type { Flick } from '../throw/types'
import { THROW } from '../numbers'
import { boardFor } from '../run/match'
import { scoreDart } from '../run/score-dart'
import { spotsOn, whereItLands } from '../run/throw-dart'

/** Somebody made up, to check the balance with. They differ only in how steadily they flick. */
export interface Player {
  name: string
  /** How much their flick speed varies: 0.3 is 30%. */
  speedSpread: number
  /** In radians. */
  angleSpread: number
}

export const PLAYERS = {
  beginner: { name: 'Beginner', speedSpread: 0.3, angleSpread: 0.09 },
  regular: { name: 'Regular', speedSpread: 0.13, angleSpread: 0.06 },
  expert: { name: 'Expert', speedSpread: 0.065, angleSpread: 0.03 },
} satisfies Record<string, Player>

/** Mostly near nothing, now and then a long way off. */
function wobble(rng: Rng): number {
  return Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next())
}

export function flickOf(player: Player, rng: Rng): Flick {
  return { speed: THROW.goodSpeed * Math.exp(wobble(rng) * player.speedSpread), angle: wobble(rng) * player.angleSpread, bend: 0 }
}

/** What a throw at this spot is worth to this player, on average. */
function worthOf(player: Player, run: Run, match: Match, aim: Point, rng: Rng, tries: number): number {
  let total = 0
  for (let i = 0; i < tries; i++) {
    const { hit, match: after } = scoreDart(run, match, whereItLands(run, match, aim, flickOf(player, rng), rng.next))
    // Points past the target win nothing extra.
    total += Math.min(hit.points, match.target - match.score) + (after.over === 'won' ? 1 : 0)
  }
  return total / tries
}

const FIRST_LOOK = 24
const SHORTLIST = 4
const SECOND_LOOK = 16

/** The places worth aiming at in this match, as places in `spotsOn`, so they still hold when the board turns. */
export function shortlist(player: Player, run: Run, match: Match, rng: Rng): number[] {
  return best(spotsOn(boardFor(run, 0)).map((_, place) => place), place => worthOf(player, run, match, spotsOn(boardFor(run, 0))[place]!, rng, FIRST_LOOK))
    .slice(0, SHORTLIST)
}

function best<Item>(items: readonly Item[], worth: (item: Item) => number): Item[] {
  return items.map(item => ({ item, worth: worth(item) })).sort((a, b) => b.worth - a.worth).map(({ item }) => item)
}

/** Aims sensibly: picks the best of a few favourite places before each dart. They never get nervous. */
export function whereToAim(player: Player, run: Run, match: Match, favourites: readonly number[], rng: Rng): Point {
  const spots = spotsOn(boardFor(run, match.hits.length))
  return best(favourites.map(place => spots[place]!), spot => worthOf(player, run, match, spot, rng, SECOND_LOOK))[0]!
}

/** Takes one of the mats offered. */
export type Picker = (game: Game, rng: Rng) => MatId

export const pickAtRandom: Picker = (game, rng) => rng.pick(game.offer)
