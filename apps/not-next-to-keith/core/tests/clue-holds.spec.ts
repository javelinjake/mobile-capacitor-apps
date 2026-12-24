import type { Clue, Seats } from '../src'
import { describe, expect, it } from 'vitest'
import { chairOnTheLeftOf, chairOnTheRightOf, clueHolds, seatsBetween } from '../src'
import { weddingWith } from './test-helpers'

describe('chairs round a table', () => {
  // The join between the last chair and the first is where round tables go wrong.
  it('makes chairs 0 and 7 neighbours at a table of eight', () => {
    expect(seatsBetween(0, 7, 8)).toBe(1)
    expect(seatsBetween(7, 0, 8)).toBe(1)
  })

  // The distance is the shorter way round, so it never matters which chair you start from.
  it('counts the shorter way round', () => {
    expect(seatsBetween(1, 7, 8)).toBe(2)
    expect(seatsBetween(2, 5, 8)).toBe(3)
  })

  // Left and right undo each other, even across the join.
  it('puts left clockwise and right anticlockwise', () => {
    expect(chairOnTheLeftOf(7, 8)).toBe(0)
    expect(chairOnTheRightOf(0, 8)).toBe(7)
    expect(chairOnTheRightOf(chairOnTheLeftOf(3, 6), 6)).toBe(3)
  })
})

describe('sitting on someone’s left', () => {
  const clue: Clue = { kind: 'leftOf', a: 'sofia', b: 'dev' }
  const wedding = weddingWith({ seats: 8 })

  // Dev in the last chair and Sofia in the first: it wraps round.
  it('means the next chair clockwise', () => {
    expect(clueHolds(clue, { dev: 7, sofia: 0 }, wedding)).toBe('yes')
  })

  // The other side is Dev's right, which is easy to flip and impossible to spot by eye.
  it('does not mean the next chair anticlockwise', () => {
    expect(clueHolds(clue, { dev: 4, sofia: 3 }, wedding)).toBe('no')
  })
})

describe('sitting opposite', () => {
  // Half way round is a different sum at every size of table.
  it.each([[6, 3], [8, 4], [10, 5]] as Array<[Seats, number]>)('is half way round a table of %i', (seats, halfway) => {
    const clue: Clue = { kind: 'opposite', a: 'mo', b: 'dev' }
    const wedding = weddingWith({ seats })
    expect(clueHolds(clue, { mo: 0, dev: halfway }, wedding)).toBe('yes')
    expect(clueHolds(clue, { mo: 1, dev: halfway + 1 }, wedding)).toBe('yes')
    expect(clueHolds(clue, { mo: 0, dev: halfway - 1 }, wedding)).toBe('no')
  })
})

describe('sitting together, apart, and with one between', () => {
  const wedding = weddingWith({ seats: 6 })

  // Neighbours break "apart" and meet "together". One further along does the opposite.
  it('tells neighbours from everybody else', () => {
    const neighbours = { keith: 5, jean: 0 }
    const oneFurther = { keith: 4, jean: 0 }
    expect(clueHolds({ kind: 'apart', a: 'keith', b: 'jean' }, neighbours, wedding)).toBe('no')
    expect(clueHolds({ kind: 'apart', a: 'keith', b: 'jean' }, oneFurther, wedding)).toBe('yes')
    expect(clueHolds({ kind: 'together', a: 'keith', b: 'jean' }, neighbours, wedding)).toBe('yes')
    expect(clueHolds({ kind: 'together', a: 'keith', b: 'jean' }, oneFurther, wedding)).toBe('no')
  })

  // One between means exactly one: not none, and not two.
  it('counts exactly one person between', () => {
    const clue: Clue = { kind: 'oneBetween', a: 'bev', b: 'ray' }
    expect(clueHolds(clue, { bev: 5, ray: 1 }, wedding)).toBe('yes')
    expect(clueHolds(clue, { bev: 5, ray: 0 }, wedding)).toBe('no')
    expect(clueHolds(clue, { bev: 5, ray: 2 }, wedding)).toBe('no')
  })
})

describe('sitting near something', () => {
  const wedding = weddingWith({ features: { cake: [3, 4] } })

  // The two clues about a place are always each other's opposite.
  it('looks at what the chair is near', () => {
    expect(clueHolds({ kind: 'atFeature', a: 'nan', feature: 'cake' }, { nan: 4 }, wedding)).toBe('yes')
    expect(clueHolds({ kind: 'atFeature', a: 'nan', feature: 'cake' }, { nan: 5 }, wedding)).toBe('no')
    expect(clueHolds({ kind: 'notAtFeature', a: 'nan', feature: 'cake' }, { nan: 4 }, wedding)).toBe('no')
    expect(clueHolds({ kind: 'notAtFeature', a: 'nan', feature: 'cake' }, { nan: 5 }, wedding)).toBe('yes')
  })
})

describe('a clue with someone still standing', () => {
  const wedding = weddingWith({ features: { cake: [3] } })

  // Early red crosses would tell people off for something they have not done yet.
  it('says not yet, whichever of them it is', () => {
    const clue: Clue = { kind: 'apart', a: 'keith', b: 'jean' }
    expect(clueHolds(clue, {}, wedding)).toBe('not yet')
    expect(clueHolds(clue, { keith: 2 }, wedding)).toBe('not yet')
    expect(clueHolds(clue, { jean: 2 }, wedding)).toBe('not yet')
    expect(clueHolds({ kind: 'atFeature', a: 'nan', feature: 'cake' }, { jean: 3 }, wedding)).toBe('not yet')
  })
})
