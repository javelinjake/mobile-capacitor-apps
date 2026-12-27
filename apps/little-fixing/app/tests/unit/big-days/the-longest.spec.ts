import { describe, expect, it } from 'vitest'
import { theLongest } from '@/features/big-days/the-longest'

describe('keeping room for everything a big day says', () => {
  it('keeps it for the longest few, once each, and not only for the longest', () => {
    // 1. Set up: nine things a page might say, one of them twice.
    const lines = ['a', 'bb', 'ccc', 'dddd', 'eeeee', 'ffffff', 'ggggggg', 'hhhhhhhh', 'hhhhhhhh']

    // 2. Do one thing: ask which to keep room for.
    const kept = theLongest(lines)

    // 3. Check: the six longest, the longest first, and nothing twice.
    expect(kept).toEqual(['hhhhhhhh', 'ggggggg', 'ffffff', 'eeeee', 'dddd', 'ccc'])
  })
})
