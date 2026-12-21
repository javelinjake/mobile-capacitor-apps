import type { OwnedCard, Player } from '../src'
import { describe, expect, it } from 'vitest'
import { collapseDuplicates, DEFAULT_CONFIG, generateCatalogue, sellValue } from '../src'

const config = DEFAULT_CONFIG
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const pro = (position: Player['position'], skip = 0) => catalogue.filter(player => player.position === position && player.rarity === 'pro')[skip]

const card = (id: string, player: Player, over: Partial<OwnedCard> = {}): OwnedCard => ({ id, playerId: player.id, stars: 1, trained: 0, copies: 0, ...over })
const collapse = (cards: OwnedCard[], lineup: Array<string | null> = [null, null, null, null, null]) => collapseDuplicates({ cards, lineup, formation: '2-2', players, config })
const worth = (cards: OwnedCard[]) => cards.reduce((sum, entry) => sum + sellValue(entry, byId.get(entry.playerId)!, config), 0)

describe('collapseDuplicates (saves from before copies stacked)', () => {
  const striker = pro('FWD')
  const other = pro('FWD', 1)

  it('leaves a squad with one card per footballer alone', () => {
    const cards = [card('a', striker), card('b', other)]
    expect(collapse(cards)).toEqual({ cards, lineup: [null, null, null, null, null], changed: false })
  })

  it('folds several cards of one footballer into the best one, as copies worth what the cards were', () => {
    const cards = [card('a', striker, { trained: 2 }), card('b', striker, { stars: 2 }), card('c', striker, { copies: 1 }), card('d', other)]
    const collapsed = collapse(cards)
    expect(collapsed.changed).toBe(true)
    // The two-star card is kept, with the best training; the others are 1 + (1 + 1) one-star copies.
    expect(collapsed.cards).toEqual([card('b', striker, { stars: 2, trained: 2, copies: 3 }), card('d', other)])
    expect(worth(collapsed.cards)).toBe(worth(cards))
  })

  it('keeps the card that is playing when the stars are level, and its lineup slot', () => {
    const cards = [card('a', striker), card('b', striker), card('d', other)]
    const collapsed = collapse(cards, [null, null, null, 'b', null])
    expect(collapsed.cards.map(entry => entry.id)).toEqual(['b', 'd'])
    expect(collapsed.lineup).toEqual([null, null, null, 'b', null])
  })

  it('plays the kept card where a folded one was, or the best player left if the kept one is already playing', () => {
    const defender = pro('DEF')
    const cards = [card('a', striker, { stars: 2 }), card('b', striker), card('c', striker), card('d', other), card('e', defender)]
    // Two copies of the striker were playing (the old rules allowed it), and one slot was left empty on purpose.
    const collapsed = collapse(cards, ['e', null, 'b', 'c', null])
    expect(collapsed.cards.map(entry => entry.id)).toEqual(['a', 'd', 'e'])
    // Slot 2 plays the kept card; slot 3 cannot (it is already on), so the other striker fills it. Slots 1 and 4 stay empty.
    expect(collapsed.lineup).toEqual(['e', null, 'a', 'd', null])
  })

  it('is the same however often it runs, and reads cards saved without a copy count', () => {
    const old = [{ id: 'a', playerId: striker.id, stars: 1, trained: 0 }, { id: 'b', playerId: striker.id, stars: 1, trained: 1 }]
    const once = collapseDuplicates({ cards: old, lineup: ['a', null, null, null, null], formation: '2-2', players, config })
    expect(once.cards).toEqual([card('a', striker, { trained: 1, copies: 1 })])
    const twice = collapse(once.cards, once.lineup)
    expect(twice).toEqual({ ...once, changed: false })
  })
})
