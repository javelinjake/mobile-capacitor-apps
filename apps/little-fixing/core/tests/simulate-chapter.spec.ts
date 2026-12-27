import type { Kind } from '../src/simulate/kinds'
import { describe, expect, it } from 'vitest'
import { hasAnswered, hasMetMerrin, isDone, messages, monthOf, village } from '../src'
import { chapterJobs, IGNORES_BOXES, playThrough, roughWalks, STAYS_FOR_MORE } from '../src/simulate'

/** Whole games by somebody who gets to the ending in November, and stays to see what comes after it. */

const walk = roughWalks(village)

describe('somebody who stays for The Other Light', () => {
  it('meets Merrin in April, with one to three more hours of the village than somebody who stops at the ending', () => {
    // 1. Set up: somebody who stops at the ending, and somebody who does not. Neither of them takes any orders, which would only pad it
    const kinds: Kind[] = [IGNORES_BOXES, { ...IGNORES_BOXES, name: STAYS_FOR_MORE.name, followsChapters: true }]

    // 2. Do one thing: play the same village with each
    const [stops, stays] = kinds.map(kind => playThrough(village, walk, kind, 1))
    const { save, finished, seconds, emptyMornings } = stays!

    // 3. Check: all eight jobs in and all four messages answered, before the year comes round to May, and never three mornings with nothing on
    expect([finished, hasMetMerrin(save), monthOf(save.day)]).toEqual([true, true, 'April'])
    expect(chapterJobs(village).filter(id => !isDone(village, save, id))).toEqual([])
    expect(messages.filter(({ id }) => !hasAnswered(save, id))).toEqual([])
    expect(emptyMornings).toBeLessThan(3)
    const hours = (seconds - stops!.seconds) / 3600
    expect(hours).toBeGreaterThan(1)
    expect(hours).toBeLessThan(3)
  })
})
