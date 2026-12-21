import type { OwnedCard } from './cards'
import type { Career, ShirtId } from './careers'
import type { Player } from './catalogue'
import type { GameConfig } from './config'
import type { FlowContext, FlowResult } from './flow'
import { trainingCost } from './cards'
import { emptyCareer, SHIRT_IDS } from './careers'
import { GameRuleError } from './errors'
import { skillLevel } from './skills'

// Fully developed footballers and their special shirts. A shirt is cosmetic: trim on the club's own kit, worn by one
// footballer. It changes no rating, skill or earnings.

/**
 * Whether nothing more can make the card better: the top star, and no training left (every session its rarity
 * allows, or rated 99). So a lower-rated favourite can still be fully developed.
 */
export function fullyDeveloped(card: OwnedCard, player: Player, config: GameConfig): boolean {
  return card.stars >= config.cards.maxStars && 'blocked' in trainingCost(card, player, config)
}

/** How far the card has come: its skill unlocked, its skill at the top level, fully developed. */
export function development(card: OwnedCard, player: Player, config: GameConfig): { firstSkill: boolean, maxSkill: boolean, full: boolean } {
  return {
    firstSkill: skillLevel(card.stars, config) > 0,
    maxSkill: skillLevel(card.stars, config) >= skillLevel(config.cards.maxStars, config),
    full: fullyDeveloped(card, player, config),
  }
}

/** What each shirt asks, in words, for the shirts list. */
export function shirtRule(shirt: ShirtId, config: Pick<GameConfig, 'matchday'>): string {
  const need = config.matchday.shirts
  const rules: Record<ShirtId, string> = {
    gold: 'Fully developed',
    century: `Fully developed and ${need.century} appearances`,
    goalscorer: `Fully developed and ${need.goalscorer} goals`,
    keeper: `Fully developed and ${need.keeper} clean sheets`,
    champions: 'Fully developed and in a title-winning side',
    legend: `Fully developed and ${need.legend} appearances`,
  }
  return rules[shirt]
}

export const SHIRT_NAMES: Record<ShirtId, string> = {
  gold: 'Gold trim',
  century: 'Century shirt',
  goalscorer: 'Goalscorer edition',
  keeper: 'Goalkeeper edition',
  champions: 'Champions edition',
  legend: 'Club legend edition',
}

/** The shirts a footballer has earned for this club, in the order they are listed. */
export function unlockedShirts(card: OwnedCard, player: Player, career: Career | undefined, config: GameConfig): ShirtId[] {
  if (!fullyDeveloped(card, player, config))
    return []
  const stats = career?.stats
  const need = config.matchday.shirts
  const earned: Record<ShirtId, boolean> = {
    gold: true,
    century: (stats?.apps ?? 0) >= need.century,
    goalscorer: (stats?.goals ?? 0) >= need.goalscorer,
    keeper: (stats?.cleanSheets ?? 0) >= need.keeper,
    champions: (stats?.titles ?? 0) >= need.champions,
    legend: (stats?.apps ?? 0) >= need.legend,
  }
  return SHIRT_IDS.filter(shirt => earned[shirt])
}

/**
 * The shirt a footballer wears: the one chosen while it is still earned, else none. A card sold and signed again
 * at one star has not earned it yet.
 */
export function shirtWorn(card: OwnedCard, player: Player, career: Career | undefined, config: GameConfig): ShirtId | null {
  const chosen = career?.shirt ?? null
  return chosen && unlockedShirts(card, player, career, config).includes(chosen) ? chosen : null
}

/**
 * Puts a special shirt on a footballer the club owns, or takes it off (`null`). Refused for a shirt they have not
 * earned. Cosmetic: nothing else changes.
 */
export function chooseShirt(ctx: FlowContext, playerId: string, shirt: ShirtId | null): FlowResult<{ playerId: string, shirt: ShirtId | null }> {
  const { state, cards, players, config } = ctx
  const card = cards.find(entry => entry.playerId === playerId)
  const player = players(playerId)
  if (!card || !player)
    throw new GameRuleError('not-owned', 'That player is not in your squad.')
  const career = state.careers[playerId]
  if (shirt !== null && !unlockedShirts(card, player, career, config).includes(shirt))
    throw new GameRuleError('shirt-locked', `${player.name} has not earned that shirt yet: ${shirtRule(shirt, config).toLowerCase()}.`)
  const next = { ...(career ?? emptyCareer()), shirt }
  return { state: { ...state, careers: { ...state.careers, [playerId]: next } }, extra: { playerId, shirt } }
}
