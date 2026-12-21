import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { describe, expect, it } from 'vitest'
import { CATEGORIES } from '../src/categories'
import { fromPrice, offers, offersFor } from '../src/offers'
import { packList } from '../src/pack-list'
import { content, FREE_PACK, packs, prompts } from '../src/packs'

describe('the question packs', () => {
  it('lists the same packs with and without their questions', () => {
    expect(content.packs).toEqual(packList)
    expect(content.packs.filter(pack => pack.free).map(pack => pack.id)).toEqual([FREE_PACK])
  })

  describe.each(packs)('$title', (pack) => {
    it('has enough questions for several games, each with a different id', () => {
      expect(pack.questions.length).toBeGreaterThanOrEqual(40)
      expect(new Set(pack.questions.map(question => question.id)).size).toBe(pack.questions.length)
    })

    it('tags every question with a category its pack lists', () => {
      const listed = content.packs.find(item => item.id === pack.id)!.categories
      for (const question of pack.questions)
        expect(listed, question.id).toContain(question.category)
    })

    it('gives every question four different options', () => {
      for (const question of pack.questions)
        expect(new Set(question.options.map(option => option.toLowerCase())).size, question.id).toBe(4)
    })

    it('does not always put the answer in the same place', () => {
      for (let index = 0; index < 4; index++) {
        const share = pack.questions.filter(question => question.answer === index).length / pack.questions.length
        expect(share, `option ${index}`).toBeGreaterThan(0.15)
        expect(share, `option ${index}`).toBeLessThan(0.35)
      }
    })
  })

  it('has at least twenty questions in each starter category', () => {
    const starter = packs.find(pack => pack.id === FREE_PACK)!
    for (const category of CATEGORIES)
      expect(starter.questions.filter(question => question.category === category.id).length, category.id).toBeGreaterThanOrEqual(20)
  })

  it('has clean drawing prompts, each different', () => {
    expect(prompts.length).toBeGreaterThanOrEqual(40)
    expect(new Set(prompts.map(prompt => prompt.toLowerCase())).size).toBe(prompts.length)
    for (const prompt of prompts)
      expect(hasBlockedWord(prompt), prompt).toBe(false)
  })
})

describe('the offers', () => {
  it('only sell packs that exist and are not free', () => {
    const paid = content.packs.filter(pack => !pack.free).map(pack => pack.id)
    for (const offer of offers) {
      if (offer.packs !== 'all')
        expect(paid).toEqual(expect.arrayContaining(offer.packs))
    }
  })

  it('lists what unlocks a pack on the day, the featured offer first', () => {
    const christmasEve = Date.UTC(2026, 11, 24)
    expect(offersFor('football', christmasEve).map(offer => offer.id)).toEqual(['pack_football', 'pass_christmas_2026'])
    expect(offersFor('football', christmasEve, ['pass_christmas_2026'])[0].id).toBe('pass_christmas_2026')
    expect(offersFor('christmas', christmasEve).map(offer => offer.id)).toEqual(['pass_christmas_2026'])
    expect(fromPrice('football', christmasEve)).toBe('£2.99')
  })

  it('says what is in every offer', () => {
    for (const offer of offers)
      expect(offer.includes.length, offer.id).toBeGreaterThan(0)
  })

  it('stops selling the pass after it expires', () => {
    expect(offersFor('football', Date.UTC(2027, 0, 16)).map(offer => offer.id)).toEqual(['pack_football'])
    expect(offersFor('christmas', Date.UTC(2027, 0, 16))).toEqual([])
  })
})
