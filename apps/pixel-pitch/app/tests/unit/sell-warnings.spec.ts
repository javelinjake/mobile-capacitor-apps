import type { SquadCard } from '@/features/game/lib/club'
import { copiesToUpgrade, DEFAULT_CONFIG, foundClub, generateCatalogue, toFielded } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { mergeProgress, pickUnder, sellSummary, sellWarnings } from '@/features/game/lib/squad'

const config = DEFAULT_CONFIG
const catalogue = generateCatalogue(config, 'pixel-pitch-catalogue')
const founded = foundClub({ clubId: 'sell-1', now: Date.UTC(2026, 11, 11, 12), config, catalogue, players: id => catalogue.find(player => player.id === id) })
const need = copiesToUpgrade(1, config)
/** The starters with `copies` banked on each, in turn. */
function squadWith(copies: number[]): SquadCard[] {
  return founded.cards.map((card, index) => {
    const player = catalogue.find(entry => entry.id === card.playerId)!
    const withCopies = { ...card, copies: copies[index] ?? 0 }
    return { card: withCopies, player, fielded: toFielded(withCopies, player, config) }
  })
}

describe('selling players with copies', () => {
  it('says how many copies a player is short of the next star', () => {
    const [none, one, ready] = squadWith([0, need - 1, need])
    expect(mergeProgress(none, config).short).toBe(need)
    expect(mergeProgress(one, config).short).toBe(1)
    expect(mergeProgress(ready, config)).toMatchObject({ ready: true, short: 0 })
  })

  it('flags the players ready to merge and those one copy short', () => {
    const squad = squadWith([need, need - 1, 0])
    const { ready, nearly } = sellWarnings(squad, config)
    expect(ready.map(entry => entry.card.id)).toEqual([squad[0].card.id])
    expect(nearly.map(entry => entry.card.id)).toEqual([squad[1].card.id])
  })

  it('tells the player what a sale loses, and that the album keeps them', () => {
    const squad = squadWith([need, need - 1, 0])
    const words = sellSummary(squad.slice(0, 3), 900, config)
    expect(words).toContain(`${squad[0].player.name} is ready to merge: selling loses that star.`)
    expect(words).toContain(`${squad[1].player.name} is one copy from the next star.`)
    expect(words).toContain('You get 900 coins. They leave your squad for good, but stay collected in your album.')
    expect(sellSummary(squadWith([0]).slice(0, 1), 50, config)).not.toContain('merge')
  })

  it('never quick-picks a player with copies banked', () => {
    const squad = squadWith([need, need - 1, 0, 0, 0])
    const pick = pickUnder(squad, 100, [], [])
    expect(pick.ids).not.toContain(squad[0].card.id)
    expect(pick.ids).not.toContain(squad[1].card.id)
    expect(pick.kept).toBe(2)
  })
})
