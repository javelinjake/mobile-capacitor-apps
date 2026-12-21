import type { Player } from './catalogue'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { Position } from './positions'
import { hashSeed } from '@ld/utils/random/rng'
import { GameRuleError } from './errors'
import { rollPack } from './packs'

/**
 * The packs bought with coins or tokens: the extra pack, the Pro pack and a Position pack. None of them is a surprise.
 * Coins and tokens can come from things bought with money (the starter offer, the premium track, gem plays, an energy
 * refill), so a random pack bought with them would be a paid random item (PEGI 16). Each shows its three players before
 * the player pays, like the transfer list. Free packs (the shelf, goals, the Pass's free track) still open as a surprise.
 */
export type OfferKind = 'buy' | 'pro' | 'arcade'

type OfferClub = Pick<ClubState, 'league' | 'extraPacks' | 'proPacks' | 'positionPacks'>

const COUNTERS: Record<OfferKind, 'extraPacks' | 'proPacks' | 'positionPacks'> = { buy: 'extraPacks', pro: 'proPacks', arcade: 'positionPacks' }

/** How many of this kind were bought today. The next offer of a kind is drawn once the one before it is bought. */
function boughtToday(state: OfferClub, kind: OfferKind, day: number) {
  const counter = state[COUNTERS[kind]]
  return counter.day === day ? counter.count : 0
}

/**
 * What the next pack of this kind holds today: three named players, drawn at the league's odds from the club, the day,
 * how many of this kind it has bought today and, for a Position pack, the position. No server secret is used (there is
 * nothing to hide, it is shown before buying), so every device shows the same three. It does not count towards the
 * Star guarantee and does not move it: a pack seen before buying has no dry spell to end.
 */
export function packOffer(clubId: string | number, state: OfferClub, kind: OfferKind, day: number, catalogue: readonly Player[], config: GameConfig, position?: Position): Player[] {
  return rollPack({
    // Sorted first, so the draw is the same whatever order the catalogue came in (the api reads it from the database).
    catalogue: [...catalogue].sort((a, b) => a.id.localeCompare(b.id)),
    tier: state.league.tier,
    pity: 0,
    seed: hashSeed(clubId, 'pack-offer', kind, kind === 'arcade' ? position ?? '' : '', day, boughtToday(state, kind, day)),
    config,
    position: kind === 'arcade' ? position : undefined,
    guaranteePro: kind === 'pro',
  }).players
}

/**
 * Checks the players the phone showed are the ones on offer now. The offer moves on after a buy, a new day or a
 * promotion, so a phone showing an old one is refused rather than sold something the player did not see.
 */
export function checkShown(offer: readonly Player[], shown: readonly string[]) {
  if (shown.length !== offer.length || offer.some((player, index) => player.id !== shown[index]))
    throw new GameRuleError('offer-changed', 'What this pack holds has changed. Look again before buying.')
}
