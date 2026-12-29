import { describe, expect, it } from 'vitest'
import { newDay } from '../src/day/new-day'
import { HUMS_TWICE, LINES_OF } from '../src/people/lines'
import { PEOPLE, personById } from '../src/people/people'

const everythingSaid = PEOPLE.map(({ id }) => ({ id, ...LINES_OF[id] }))

describe('the twelve', () => {
  it('have five openers each, and two lines for coming up, being cross and saying yes', () => {
    for (const { id, first, more, cross, yes } of everythingSaid) {
      expect(first, id).toHaveLength(5)
      expect([more.length, cross.length, yes.length], id).toEqual([2, 2, 2])
    }
  })

  it('never say the same thing as each other', () => {
    const lines = everythingSaid.flatMap(({ first, more, cross, yes, gone }) => [...first, ...more, ...cross, ...yes, gone])

    expect(new Set(lines).size).toBe(lines.length)
  })

  it('name their new price whenever they come up, and only then', () => {
    for (const { first, more, cross, yes, gone } of everythingSaid) {
      for (const line of [...more, ...cross])
        expect(line.split('{offer}'), line).toHaveLength(2)
      for (const line of [...first, ...yes, gone])
        expect(line).not.toContain('{')
    }
  })

  it('keep it short enough for the panel', () => {
    for (const { first, more, cross, yes, gone } of everythingSaid) {
      for (const line of [...first, ...more, ...cross, ...yes, gone])
        expect(line.length, line).toBeLessThanOrEqual(56)
    }
  })

  it('include a professor who hums twice only when he’d pay more than usual', () => {
    const professors = Array.from({ length: 600 }, (_, game) => newDay({ game: game + 1, number: 9, jobsDone: 5, board: [], isUnlocked: true }))
      .flatMap(({ here }) => here)
      .filter(someone => someone?.who === 'lund')
      .map(someone => ({ humsTwice: HUMS_TWICE.includes(someone!.opener), isKeen: someone!.top > someone!.usual * personById('lund').top }))

    expect(professors.length).toBeGreaterThan(50)
    for (const { humsTwice, isKeen } of professors)
      expect(humsTwice).toBe(isKeen)
    for (const [index, line] of LINES_OF.lund.first.entries())
      expect(line.split('Hm.').length > 2, line).toBe(HUMS_TWICE.includes(index))
  })
})
