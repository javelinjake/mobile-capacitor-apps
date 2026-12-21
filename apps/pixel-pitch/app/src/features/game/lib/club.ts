import type { Fielded, GameConfig, GameResponse, OwnedCard, Player, PlayerLookup, PoolPlayer, ShirtId, Side } from '@ld/pixel-pitch-core'
import { lineupForMatch, rivalAt, scoreLineup, shirtWorn, toFielded } from '@ld/pixel-pitch-core'

export function kitOf(game: GameResponse): readonly [string, string] {
  return [game.club.kitPrimary, game.club.kitSecondary]
}

/** The other side's kit in the arcade: red, or blue if the club plays in red, so the two never look alike. */
export function rivalKit(kit: readonly [string, string]): readonly [string, string] {
  return kit[0].toLowerCase() === '#e2483d' ? ['#3f7fd6', '#f4f4f4'] : ['#e2483d', '#f4f4f4']
}

/** The squad as the lineup tools see it: every card with its catalogue player, rated with stars and training. */
export function squadPool(cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig): PoolPlayer[] {
  return cards.flatMap((card) => {
    const player = players(card.playerId)
    return player ? [{ id: card.id, ...toFielded(card, player, config) }] : []
  })
}

export function currentScore(game: GameResponse, players: PlayerLookup, config: GameConfig) {
  const lineup = lineupForMatch(game.club.state, game.cards, players, config)
  return scoreLineup(lineup.formation, lineup.players, config, lineup.bonus)
}

/** The rival in the next match: the league plays the five rivals in turn. */
export function nextRival(game: GameResponse, config: GameConfig) {
  const { tier, fixtureNo } = game.club.state.league
  return rivalAt(tier, fixtureNo, config)
}

export function rivalSide(rival: ReturnType<typeof nextRival>): Side {
  return { formation: rival.formation, att: rival.att, def: rival.def }
}

export interface SquadCard {
  card: OwnedCard
  player: Player
  fielded: Fielded
  /** The special shirt they wear (`shirtWorn`), if any. */
  shirt?: ShirtId | null
}

export function squadCards(game: GameResponse, players: PlayerLookup, config: GameConfig): SquadCard[] {
  return game.cards.flatMap((card) => {
    const player = players(card.playerId)
    return player ? [{ card, player, fielded: toFielded(card, player, config), shirt: shirtWorn(card, player, game.club.state.careers[card.playerId], config) }] : []
  })
}
