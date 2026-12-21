import type { GameConfig, GameResponse, OwnedCard, Player } from '@ld/pixel-pitch-core'
import { copiesToUpgrade, FORMATIONS, lineupForMatch, positionFit, toFielded, upgradeDelta } from '@ld/pixel-pitch-core'

/** A one-star, untrained card of a player, as a signing or a transfer gives them. */
const fresh = (player: Player): OwnedCard => ({ id: 'candidate', playerId: player.id, stars: 1, trained: 0, copies: 0 })

export interface SigningFit {
  /** What signing them does for this club, in a line. */
  text: string
  /** Good news (a copy towards a star, a place in the lineup) or not. */
  good: boolean
  /** How much the lineup gains (0 for a copy, or for someone who would not get in): to rank choices. */
  gain: number
}

/**
 * What signing a player would do for this club: a copy towards the next star of a card the club has, or, for someone
 * new, the place they would take in the lineup (by rating, or by linking with more of the starters). Used wherever a
 * player is weighed before signing: the transfer list and a Star Signing's three.
 */
export function signingFit(player: Player, game: GameResponse, lookup: (id: string) => Player | undefined, config: GameConfig): SigningFit {
  const { state } = game.club
  const card = game.cards.find(entry => entry.playerId === player.id)
  if (card) {
    if (card.stars >= config.cards.maxStars)
      return { text: 'You have them at top stars: a copy adds to their sell value.', good: false, gain: 0 }
    const need = copiesToUpgrade(card.stars, config)
    const have = card.copies + 1
    return have >= need
      ? { text: `You have them: this copy makes them ready to merge into ${'★'.repeat(card.stars + 1)}.`, good: true, gain: 0 }
      : { text: `You have them: a copy, ${have} of ${need} towards ${'★'.repeat(card.stars + 1)}.`, good: true, gain: 0 }
  }
  const lineup = lineupForMatch(state, game.cards, lookup, config)
  const candidate = toFielded(fresh(player), player, config)
  const upgrade = upgradeDelta(lineup.formation, lineup.players, candidate, config)
  if (upgrade.delta <= 0.05)
    return { text: 'New to your club. Would not get into your lineup today.', good: false, gain: 0 }
  const replaced = upgrade.slot === null ? null : lineup.names?.[upgrade.slot]
  if (upgrade.slot === null || !replaced)
    return { text: 'New to your club. Fills an empty place in your lineup.', good: true, gain: upgrade.delta }
  const role = FORMATIONS[lineup.formation].roles[upgrade.slot]
  const out = lineup.players[upgrade.slot]
  const byChemistry = out ? candidate.rating * positionFit(candidate, role) <= out.rating * positionFit(out, role) : false
  return { text: byChemistry ? `New to your club. Lifts your lineup in for ${replaced}, by chemistry.` : `New to your club. Better than ${replaced} in your lineup.`, good: true, gain: upgrade.delta }
}
