import { BANDS, startWeekend, TROUBLES } from '@ld/mudfest-core'
import { describe, expect, it } from 'vitest'
import { cash, forecastWords, timeWords, troubleWords, twistWords } from '@/lib/words'

describe('words', () => {
  it('has a question and two answers for every trouble, and something to say about both', () => {
    const w = startWeekend({ seed: 1 })
    w.bill = [0, 5, 10]
    TROUBLES.forEach((_, index) => {
      const { what, ways } = troubleWords(index)
      expect(what(w).length).toBeGreaterThan(5)
      expect(ways).toHaveLength(2)
      // Short enough for a button on a small phone.
      for (const way of ways) {
        expect(way.do.length).toBeLessThanOrEqual(26)
        expect(way.then.length).toBeGreaterThan(3)
      }
    })
  })

  it('says something about every band', () => {
    for (const { twist } of BANDS)
      expect(twistWords(twist)).not.toBe('')
  })

  it('writes money and the time the way people do', () => {
    expect(cash(6000)).toBe('£6,000')
    expect(cash(-350)).toBe('-£350')
    expect(timeWords(0)).toBe('2pm')
    expect(forecastWords(0)).toBe('Rain 5.40pm to 7.40pm')
  })
})
