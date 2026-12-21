import type { OwnedCard, Player } from '../src'
import { describe, expect, it } from 'vitest'
import { applySignings, benchCount, benchHasRoom, canUpgrade, cardRating, copiesToUpgrade, DEFAULT_CONFIG, generateCatalogue, HAIR_COLOURS, HAIR_STYLES, normaliseCard, planSignings, RARITIES, sellValue, SKIN_TONES, toFielded, train, trainingCost, upgradeCard } from '../src'

const config = DEFAULT_CONFIG
const catalogue = generateCatalogue(config)
const star = catalogue.find(player => player.rarity === 'star')!
const grassroots = catalogue.find(player => player.rarity === 'grassroots')!

const card = (id: string, player: Player, over: Partial<OwnedCard> = {}): OwnedCard => ({ id, playerId: player.id, stars: 1, trained: 0, copies: 0, ...over })

describe('generateCatalogue', () => {
  it('makes the 200 players the spec asks for, split by rarity', () => {
    expect(catalogue).toHaveLength(200)
    for (const rarity of RARITIES)
      expect(catalogue.filter(player => player.rarity === rarity)).toHaveLength(config.cards.catalogueCounts[rarity])
  })

  it('gives every player a rating inside their rarity\'s band', () => {
    for (const player of catalogue) {
      const [low, high] = config.cards.ratingBands[player.rarity]
      expect(player.rating).toBeGreaterThanOrEqual(low)
      expect(player.rating).toBeLessThanOrEqual(high)
    }
  })

  it('has every position in every rarity, with goalkeepers the rarest', () => {
    for (const rarity of RARITIES) {
      const ofRarity = catalogue.filter(player => player.rarity === rarity)
      for (const position of ['GK', 'DEF', 'MID', 'FWD'])
        expect(ofRarity.some(player => player.position === position), `${rarity} has no ${position}`).toBe(true)
    }
    const count = (position: string) => catalogue.filter(player => player.position === position).length
    expect(count('GK')).toBeLessThan(count('DEF'))
  })

  it('spreads players across the four nations evenly', () => {
    const counts = [0, 1, 2, 3].map(nation => catalogue.filter(player => player.nation === nation).length)
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(5)
    expect(counts.every(value => value > 0)).toBe(true)
  })

  it('gives a second position to about half the outfielders, always next door, and never to goalkeepers', () => {
    expect(catalogue.filter(player => player.position === 'GK').every(player => !player.altPosition)).toBe(true)
    const outfield = catalogue.filter(player => player.position !== 'GK')
    const share = outfield.filter(player => player.altPosition).length / outfield.length
    expect(share).toBeGreaterThan(0.35)
    expect(share).toBeLessThan(0.65)
    for (const player of outfield.filter(entry => entry.altPosition)) {
      expect(player.altPosition).not.toBe('GK')
      expect(player.altPosition).not.toBe(player.position)
      if (player.position === 'DEF')
        expect(player.altPosition).toBe('MID')
      if (player.position === 'FWD')
        expect(player.altPosition).toBe('MID')
    }
  })

  it('has unique names and ids, and valid sprite parts', () => {
    expect(new Set(catalogue.map(player => player.name)).size).toBe(200)
    expect(catalogue.map(player => player.id)).toEqual(Array.from({ length: 200 }, (_, index) => `p${String(index + 1).padStart(3, '0')}`))
    for (const { sprite } of catalogue) {
      expect(sprite.skin).toBeLessThan(SKIN_TONES)
      expect(sprite.hairStyle).toBeLessThan(HAIR_STYLES.length)
      expect(sprite.hairColour).toBeLessThan(HAIR_COLOURS.length)
    }
  })

  it('is the same every time for one seed, and different for another', () => {
    expect(generateCatalogue(config)).toEqual(catalogue)
    expect(generateCatalogue(config, 'another seed')).not.toEqual(catalogue)
  })
})

describe('card rating', () => {
  it('is the player\'s rating, +6 per star above the first, +1 per training', () => {
    expect(cardRating(card('a', star), star, config)).toBe(star.rating)
    expect(cardRating(card('a', star, { stars: 3 }), star, config)).toBe(star.rating + 12)
    expect(cardRating(card('a', star, { stars: 2, trained: 2 }), star, config)).toBe(star.rating + 8)
  })

  it('never goes past 99', () => {
    expect(cardRating(card('a', star, { stars: 5, trained: 6 }), star, config)).toBe(99)
  })

  it('carries position and nation into the lineup', () => {
    expect(toFielded(card('a', star), star, config)).toEqual({ position: star.position, altPosition: star.altPosition, nation: star.nation, rating: star.rating })
  })
})

describe('selling', () => {
  it('pays the spec\'s values per rarity', () => {
    const value = (rarity: string) => sellValue(card('a', catalogue.find(player => player.rarity === rarity)!), catalogue.find(player => player.rarity === rarity)!, config)
    expect(RARITIES.map(value)).toEqual([50, 150, 600, 3000, 20_000])
  })

  it('values a merged card at the cards that went into it, and each spare copy as one more', () => {
    expect(sellValue(card('a', star, { stars: 2 }), star, config)).toBe(9000)
    expect(sellValue(card('a', star, { stars: 3 }), star, config)).toBe(27_000)
    expect(sellValue(card('a', star, { copies: 2 }), star, config)).toBe(9000)
  })
})

describe('training', () => {
  it('costs more each time and stops at the cap for the rarity', () => {
    let current = card('a', grassroots)
    const costs: number[] = []
    for (let step = 0; step < config.cards.trainingCap.grassroots; step++) {
      const result = train(current, grassroots, config)
      costs.push(result.cost)
      current = result.card
    }
    expect(costs).toEqual([100, 200, 300])
    expect(current.trained).toBe(3)
    expect(trainingCost(current, grassroots, config)).toEqual({ blocked: 'maxed' })
    expect(() => train(current, grassroots, config)).toThrow('fully trained')
  })

  it('lets better rarities be trained further', () => {
    expect(config.cards.trainingCap.legend).toBeGreaterThan(config.cards.trainingCap.grassroots)
  })

  it('will not take coins for a card already rated 99, even below its cap', () => {
    // Five stars puts any Star past 99, with every training session still to come.
    const top = card('a', star, { stars: 5 })
    expect(cardRating(top, star, config)).toBe(99)
    expect(trainingCost(top, star, config)).toEqual({ blocked: 'max-rating' })
    expect(() => train(top, star, config)).toThrow('rated 99')
  })
})

describe('copies and merging', () => {
  it('takes 2 spare copies for the second star, then 6, 18 and 54: the same as merging three cards each time', () => {
    expect([1, 2, 3, 4].map(stars => copiesToUpgrade(stars, config))).toEqual([2, 6, 18, 54])
  })

  it('merges spare copies into the next star on the same card, keeping its training and any copies left over', () => {
    const ready = card('a', star, { copies: 3, trained: 2 })
    expect(canUpgrade(ready, config)).toBe(true)
    const merged = upgradeCard(ready, config)
    expect(merged).toEqual({ ...ready, stars: 2, copies: 1 })
    expect(cardRating(merged, star, config)).toBe(star.rating + 6 + 2)
    // Merging never changes what the card sells for.
    expect(sellValue(merged, star, config)).toBe(sellValue(ready, star, config))
  })

  it('refuses without enough copies, or at the top star level', () => {
    expect(canUpgrade(card('a', star, { copies: 1 }), config)).toBe(false)
    expect(() => upgradeCard(card('a', star, { copies: 1 }), config)).toThrow('needs 2 spare copies')
    expect(canUpgrade(card('a', star, { stars: 5, copies: 500 }), config)).toBe(false)
    expect(() => upgradeCard(card('a', star, { stars: 5, copies: 500 }), config)).toThrow('top star level')
  })

  it('reads a card saved before copies stacked as having none', () => {
    expect(normaliseCard({ id: 'a', playerId: star.id, stars: 1, trained: 0 })).toEqual(card('a', star))
  })
})

describe('signing a pack', () => {
  it('stacks a footballer already owned, or signed earlier in the same pack, and gives everyone else a bench place', () => {
    const owned = [card('a', star)]
    const plan = planSignings(owned, [null, null, null, null, null], [star.id, grassroots.id, grassroots.id], ['sign', 'sign', 'sign'], 5)
    expect(plan.outcomes).toEqual(['copy', 'new', 'copy'])
    expect(plan.places).toBe(1)
    expect(plan.room).toBe(4)
    expect(plan.fits).toBe(true)
    const after = applySignings(owned, [star.id, grassroots.id, grassroots.id], plan.outcomes, index => `new-${index}`)
    expect(after).toEqual([card('a', star, { copies: 1 }), card('new-1', grassroots, { copies: 1 })])
  })

  it('does not fit new players into a full bench, but a copy always fits', () => {
    const full = [card('a', star), card('b', grassroots)]
    expect(planSignings(full, [null, null, null, null, null], [catalogue[40].id], ['sign'], 2).fits).toBe(false)
    expect(planSignings(full, [null, null, null, null, null], [star.id], ['sign'], 2).fits).toBe(true)
    expect(planSignings(full, [null, null, null, null, null], [catalogue[40].id], ['sell'], 2).outcomes).toEqual(['sell'])
  })
})

describe('bench', () => {
  // Five in the lineup and one short of a full bench.
  const many = Array.from({ length: config.cards.benchSize + 4 }, (_, index) => card(`c${index}`, grassroots))

  it('counts only the cards outside the lineup', () => {
    expect(benchCount(many, ['c0', 'c1', 'c2', 'c3', 'c4'])).toBe(config.cards.benchSize - 1)
    expect(benchCount(many, [null, null, null, null, null])).toBe(config.cards.benchSize + 4)
  })

  it('has room for the bench size (40), not one more', () => {
    const lineup = ['c0', 'c1', 'c2', 'c3', 'c4']
    expect(benchHasRoom(many, lineup, config.cards.benchSize)).toBe(true)
    expect(benchHasRoom(many, lineup, config.cards.benchSize, 2)).toBe(false)
  })
})
