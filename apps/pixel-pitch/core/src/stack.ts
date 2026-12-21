import type { OwnedCard } from './cards'
import type { Player } from './catalogue'
import type { GameConfig } from './config'
import type { PoolPlayer } from './lineup'
import type { FormationId } from './positions'
import { normaliseCard, toFielded } from './cards'
import { fillSlots } from './lineup'

export interface Collapsed {
  cards: OwnedCard[]
  lineup: Array<string | null>
  /** Whether any cards were folded together, so the store must write the squad back. */
  changed: boolean
}

/**
 * A squad saved before copies stacked can hold several cards of one footballer. This folds each footballer into one
 * card, losing nothing: the card kept is the highest star (then the one playing, then the first), it takes the best
 * training any of them had, and every other card becomes spare copies at what it is worth in one-star cards
 * (`mergeCopies` to the power of its stars above one), plus any copies it had banked. Its sell value is unchanged.
 *
 * A lineup slot that held a folded card plays the kept card, unless the kept card is already playing; then the slot
 * is filled with the best player left for it (`fillSlots`). A slot the player left empty stays empty. Pure and
 * idempotent: a squad with one card per footballer comes back unchanged.
 */
export function collapseDuplicates(input: { cards: ReadonlyArray<Omit<OwnedCard, 'copies'> & { copies?: number | null }>, lineup: ReadonlyArray<string | null>, formation: FormationId, players: (playerId: string) => Player | undefined, config: GameConfig }): Collapsed {
  const { lineup, formation, players, config } = input
  const cards = input.cards.map(normaliseCard)
  const playing = new Set(lineup.filter((id): id is string => id !== null))

  const groups = new Map<string, OwnedCard[]>()
  for (const card of cards)
    groups.set(card.playerId, [...(groups.get(card.playerId) ?? []), card])
  if ([...groups.values()].every(group => group.length === 1))
    return { cards, lineup: [...lineup], changed: false }

  /** For each folded card, the card it went into. */
  const keptFor = new Map<string, string>()
  const kept = new Map<string, OwnedCard>()
  for (const group of groups.values()) {
    const order = new Map(group.map((card, index) => [card.id, index]))
    const [keeper, ...others] = [...group].sort((a, b) => b.stars - a.stars || Number(playing.has(b.id)) - Number(playing.has(a.id)) || order.get(a.id)! - order.get(b.id)!)
    const copies = keeper.copies + others.reduce((sum, card) => sum + config.cards.mergeCopies ** (card.stars - 1) + card.copies, 0)
    kept.set(keeper.id, { ...keeper, trained: Math.max(...group.map(card => card.trained)), copies })
    for (const card of others)
      keptFor.set(card.id, keeper.id)
  }
  // Cards in their first order, one per footballer.
  const next = cards.filter(card => kept.has(card.id)).map(card => kept.get(card.id)!)

  // Slots playing a folded card play the kept one, unless it is already on the pitch.
  const onPitch = new Set(lineup.filter((id): id is string => id !== null && !keptFor.has(id)))
  const emptied: number[] = []
  const moved = lineup.map((id, slot) => {
    if (id === null || !keptFor.has(id))
      return id
    const keeper = keptFor.get(id)!
    if (onPitch.has(keeper)) {
      emptied.push(slot)
      return null
    }
    onPitch.add(keeper)
    return keeper
  })

  const pool: PoolPlayer[] = next.flatMap((card) => {
    const player = players(card.playerId)
    return player ? [{ id: card.id, ...toFielded(card, player, config) }] : []
  })
  return { cards: next, lineup: fillSlots(formation, moved, pool, emptied), changed: true }
}
