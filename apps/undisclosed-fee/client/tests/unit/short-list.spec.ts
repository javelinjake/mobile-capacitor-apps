import type { AnswerListEntry } from '@ld/undisclosed-fee-core'
import { describe, expect, it } from 'vitest'
import { SHORT, shortList } from '../../src/lib/game/short-list'

/** `count` answers, cheapest first: p0 is free, the last costs the most. */
function answers(count: number, patch: Record<number, Partial<AnswerListEntry>> = {}): AnswerListEntry[] {
  return Array.from({ length: count }, (_, index) => ({ personId: `p${index}`, name: `Player ${index}`, fee: index, band: 'solid' as const, mine: false, pickedToday: 0, ...patch[index] }))
}

describe('the answers shown first', () => {
  it('leaves a list that fits alone', () => {
    const all = answers(SHORT)
    expect(shortList(all)).toBe(all)
  })

  it('keeps yours, your mates\' and the most signed, then fills up with the cheapest, in fee order', () => {
    const all = answers(200, { 150: { mine: true }, 90: { pickedToday: 40 }, 120: { pickedToday: 3 } })
    const shown = shortList(all, new Map([['p180', ['Rich']], ['p3', ['Tom']]]))
    expect(shown).toHaveLength(SHORT)
    const ids = shown.map(answer => answer.personId)
    expect(ids).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p90', 'p120', 'p150', 'p180'])
  })

  it('never drops yours or a mate\'s for a popular answer', () => {
    const all = answers(60, Object.fromEntries(Array.from({ length: 30 }, (_, index) => [index, { pickedToday: 50 - index }])))
    all[59] = { ...all[59]!, mine: true }
    const shown = shortList(all, new Map([['p58', ['Adam']]]))
    expect(shown.map(answer => answer.personId)).toEqual([...Array.from({ length: 10 }, (_, index) => `p${index}`), 'p58', 'p59'])
  })
})
