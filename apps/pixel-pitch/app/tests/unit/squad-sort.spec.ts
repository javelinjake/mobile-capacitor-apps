import type { SquadCard } from '@/features/game/lib/club'
import { DEFAULT_CONFIG, foundClub, generateCatalogue, toFielded } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { sortSquad } from '@/features/game/lib/squad'

const config = DEFAULT_CONFIG
const catalogue = generateCatalogue(config, 'pixel-pitch-catalogue')
const founded = foundClub({ clubId: 'sort-1', now: Date.UTC(2026, 11, 8, 12), config, catalogue, players: id => catalogue.find(player => player.id === id) })
const squad: SquadCard[] = founded.cards.map((card) => {
  const player = catalogue.find(entry => entry.id === card.playerId)!
  return { card, player, fielded: toFielded(card, player, config) }
})
// Later in the stored list is newer: the last card is the newest signing.
const order = new Map(squad.map((entry, index) => [entry.card.id, index]))

describe('sorting the players list', () => {
  it('orders by rating, highest first, with new signings in their place and not pinned on top', () => {
    const sorted = sortSquad(squad, 'rating', order, config)
    const ratings = sorted.map(entry => entry.fielded.rating)
    expect(ratings).toEqual([...ratings].sort((a, b) => b - a))
    // The weakest player, even when they are the newest, is not moved to the top.
    const weakest = sorted.at(-1)!
    const reordered = new Map(order)
    reordered.set(weakest.card.id, squad.length)
    expect(sortSquad(squad, 'rating', reordered, config).at(-1)!.card.id).toBe(weakest.card.id)
  })

  it('puts the newest first only when Newest is chosen', () => {
    const newest = squad.at(-1)!
    expect(sortSquad(squad, 'newest', order, config)[0].card.id).toBe(newest.card.id)
  })
})
