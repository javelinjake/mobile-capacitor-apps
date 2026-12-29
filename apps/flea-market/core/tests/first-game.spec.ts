import type { StallView } from '../src'
import { describe, expect, it } from 'vitest'
import { canPair, firstGame, isSame, lookAt, newSave, stallOpened, tapped } from '../src'

const STARTS = Array.from({ length: 60 }, (_, at) => 1 + at * 35_791_394)

function pairFor({ board, here }: StallView) {
  for (const [from, held] of board.entries()) {
    const to = board.findIndex((other, at) => at > from && held !== null && other !== null && canPair(held, other))
    if (held && to >= 0 && here.some(customer => customer && isSame(customer.wants, { line: held.line, step: held.step + 1 })))
      return { from, to }
  }
  return null
}

describe('the first morning', () => {
  it('has two things to put together, for somebody who wants what they make, within four goes', () => {
    for (const start of STARTS) {
      let save = stallOpened(newSave(), firstGame(start))
      let pair = null
      for (let out = 0; out < 4 && !pair; out++) {
        save = tapped(save, { kind: 'van' }).save
        pair = pairFor(lookAt(save.today!))
      }
      expect(pair, `starting from ${start}`).not.toBeNull()
      const { save: after, happened } = tapped(save, { kind: 'put', ...pair! })
      expect(happened.kind).toBe('made')
      expect(lookAt(after.today!).here.some(customer => customer?.readyAt !== null)).toBe(true)
    }
  })

  it('is the same one from the same number, and different from different ones', () => {
    expect(firstGame(12)).toBe(firstGame(12))
    expect(new Set(STARTS.map(firstGame)).size).toBeGreaterThan(STARTS.length / 2)
  })
})
