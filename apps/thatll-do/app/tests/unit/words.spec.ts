import type { FieldResult } from '@ld/thatll-do-core'
import { placeRows } from '@ld/thatll-do-core'
import { describe, expect, it } from 'vitest'
import { allHomeWords, fetchedWords, lambsWords, leftOutWords, shutWords, tooManyWords } from '@/features/fields/result-words'
import { bestWords, goWords, lostWords, nextGoWords, timeWords } from '@/features/trial/trial-words'
import { clockWords, secondsWords } from '@/lib/words'

const result: FieldResult = { id: 12, count: 172, home: 172, lost: 0, seconds: 38.2, stars: 3, isNew: false, lambs: 4, flock: 176 }

describe('times', () => {
  it('reads like a clock', () => {
    expect(clockWords(0)).toBe('0:00')
    expect(clockWords(62.4)).toBe('1:02')
    expect(clockWords(62.4, true)).toBe('1:02.4')
    expect(clockWords(59.96)).toBe('1:00')
  })

  it('reads like a sentence', () => {
    expect(secondsWords(1)).toBe('1 second')
    expect(secondsWords(38.2)).toBe('38 seconds')
    expect(secondsWords(60)).toBe('a minute')
    expect(secondsWords(124)).toBe('2 minutes and 4 seconds')
  })
})

describe('when a field is over', () => {
  it('says how long it took, and how that compares', () => {
    expect(allHomeWords(result, false)).toBe('172 sheep in 38 seconds.')
    expect(allHomeWords({ ...result, bestBefore: 46 }, false)).toBe('172 sheep in 38 seconds. That’s 8 quicker than your best.')
    expect(allHomeWords({ ...result, bestBefore: 38.4 }, false)).toBe('172 sheep in 38 seconds. The same as your best.')
    expect(allHomeWords({ ...result, bestBefore: 30 }, false)).toBe('172 sheep in 38 seconds. Your best is 0:30.')
    expect(allHomeWords(result, true)).toBe('All 172 of them, in your own time.')
  })

  it('says who got left out, and that practice costs nobody', () => {
    expect(leftOutWords({ lost: 3, flock: 169, isNew: true })).toBe('Three got left out overnight, so you’re down to 169.')
    expect(leftOutWords({ lost: 1, flock: 172, isNew: false })).toBe('One got left out overnight. This one’s only practice, so you’ve still got 172.')
    expect(tooManyWords({ count: 10, lost: 4 })).toContain('the most you can leave here is one')
  })

  it('says why the Fell is shut', () => {
    expect(shutWords(184)).toBe('The Fell wants 200 sheep, and you’ve got 184. Three stars at an old field bring lambs.')
  })

  it('counts lambs and strays properly', () => {
    expect(lambsWords(4, 176)).toBe('Four lambs were born. You’ve got 176 sheep now.')
    expect(lambsWords(1, 60)).toBe('A lamb was born. You’ve got 60 sheep now.')
    expect(fetchedWords(1, 172)).toBe('The neighbour found it. You’re back up to 172.')
    expect(fetchedWords(2, 172)).toBe('The neighbour found them both. You’re back up to 172.')
    expect(fetchedWords(17, 172)).toBe('The neighbour found all 17. You’re back up to 172.')
  })
})

describe('the weekly trial', () => {
  it('adds ten seconds for each stray, and shows its working', () => {
    expect(goWords({ seconds: 63, lost: 0 })).toBe('Sixty sheep in 1:03, none lost.')
    expect(goWords({ seconds: 58, lost: 2 })).toBe('0:58 on the clock. Two lost, 10 seconds each, so that’s 1:18.')
    expect(goWords({ seconds: 58, lost: 1 })).toBe('0:58 on the clock. One lost, which adds 10 seconds, so that’s 1:08.')
    expect([0, 1, 2].map(lostWords)).toEqual(['none lost', '1 lost, 10 seconds', '2 lost, 10 seconds each'])
  })

  it('says which go is next, and whether the last one was any good', () => {
    expect([0, 1, 2].map(nextGoWords)).toEqual(['Go one of three', 'Go two of three', 'Go three of three'])
    const [one, two] = [{ go: 1, seconds: 63, lost: 0 }, { go: 2, seconds: 60, lost: 1 }]
    expect(bestWords(one, one, 1)).toBe('')
    expect(bestWords(two, one, 2)).toBe('Your best is still 1:03.')
    expect(bestWords(two, two, 2)).toBe('That’s your best this week.')
  })

  it('gives a tenth to two times that would read the same', () => {
    const rows = placeRows([
      { id: 'a', name: 'Marcus', best: { seconds: 62.1, lost: 0 } },
      { id: 'b', name: 'Priya', best: { seconds: 62.9, lost: 0 } },
      { id: 'c', name: 'Dad', best: { seconds: 134, lost: 1 } },
      { id: 'd', name: 'Leah' },
    ])
    expect(rows.map(row => timeWords(rows, row))).toEqual(['1:02.1', '1:02.9', '2:14', ''])
  })
})
