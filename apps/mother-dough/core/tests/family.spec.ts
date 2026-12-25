import type { Relative } from '../src'
import { describe, expect, it } from 'vitest'
import { beenGoingSince, DAY, factsAbout, FOUNDERS, generationWords, howFar, indexFamily, isTownId, labelOf, livingUntil, sayFacts, startedBy, townById, TOWNS, treeAround } from '../src'
import { monday, relative } from './helpers'

/** The family on the design: Moira, Bubbles and Priya's, Gerald and Stodge, Little G. */
const FAMILY: Relative[] = [
  relative('1', null, { founder: 'moira', generation: 0, name: null, living: false, look: 'green' }),
  relative('2', '1', { name: 'Bubbles', town: 'hull' }),
  relative('3', '1', { name: 'Priya’s', town: 'romsey' }),
  relative('4', '3', { generation: 2, name: 'Gerald', isMine: true, town: 'inverness' }),
  relative('5', '3', { generation: 2, name: 'Stodge' }),
  relative('6', '4', { generation: 3, name: 'Little G' }),
]

describe('the tree', () => {
  const index = indexFamily(FAMILY)
  const names = (id: string) => treeAround(index, id)!.rows.map(row => row.shown.map(one => labelOf(one).name))

  it('opens on yours, with where he came from above and his own below', () => {
    expect(names('4')).toEqual([['Moira'], ['Bubbles', 'Priya’s'], ['Gerald', 'Stodge'], ['Little G']])
    expect(treeAround(index, '4')!.founder).toBeNull()
  })

  it('opens on any of them, and says how far up the founder is', () => {
    expect(names('1')).toEqual([['Moira'], ['Bubbles', 'Priya’s']])
    expect(names('6')).toEqual([['Priya’s'], ['Gerald', 'Stodge'], ['Little G'], []])
    expect(treeAround(index, '6')!.founder).toMatchObject({ between: 1, relative: { id: '1' } })
    expect(treeAround(index, '99')).toBeNull()
  })

  it('shows three across at most, always with the one that matters', () => {
    const many = indexFamily([FAMILY[0]!, ...Array.from({ length: 30 }, (_, index) => relative(String(index + 10), '1'))])
    const row = treeAround(many, '35')!.rows[1]!
    expect(row.shown.map(({ id }) => id)).toEqual(['10', '11', '35'])
    expect(row.hidden).toBe(27)
  })

  it('keeps the pieces of one who has been deleted', () => {
    const gone = indexFamily(FAMILY.map(one => one.id === '3' ? { ...one, name: null, town: null, living: false } : one))
    expect(treeAround(gone, '4')!.rows[1]!.shown.map(one => labelOf(one))).toEqual([{ name: 'Bubbles', under: 'Hull' }, { name: 'Someone', under: 'Somewhere' }])
    expect(treeAround(gone, '3')!.rows[2]!.shown).toHaveLength(2)
  })
})

describe('what there is to say about it', () => {
  it('counts the towns, the oldest and the furthest', () => {
    const facts = factsAbout(FAMILY, monday + 97 * DAY + 1000)
    expect(facts).toEqual({ towns: 3, oldestDays: 97, furthest: 'Inverness' })
    expect(sayFacts(41, { ...facts, towns: 9 })).toEqual({ headline: '41 alive, in 9 towns', more: 'The oldest is 97 days. The furthest got to Inverness.' })
  })

  it('has something to say about a family of one', () => {
    const facts = factsAbout([FAMILY[0]!, relative('4', '1', { isMine: true })], monday + 10)
    expect(sayFacts(1, facts)).toEqual({ headline: '1 alive', more: 'Brand new.' })
  })

  it('calls the fifth one the fifth generation, five splits from Moira', () => {
    expect(generationWords(5)).toBe('Fifth generation')
    expect(generationWords(23)).toBe('23rd generation')
    expect(beenGoingSince('moira', 5)).toBe('It’s been going since Moira’s, five splits ago.')
    expect(beenGoingSince('moira', 1)).toBe('It’s straight from Moira’s, in Leeds.')
    expect(startedBy('moira')).toBe('Started by Moira in Leeds, 2026')
  })

  it('counts him as living for a fortnight after a feed, or after the longest the fridge can keep him', () => {
    expect(livingUntil({ lastFedAt: monday })).toBe(monday + 14 * DAY)
    expect(livingUntil({ lastFedAt: monday, fridgeSince: monday + DAY })).toBe(monday + 71 * DAY)
  })
})

describe('towns and founders', () => {
  it('has every founder in a town on the list', () => {
    expect(FOUNDERS).toHaveLength(12)
    expect(FOUNDERS.filter(({ town }) => !isTownId(town))).toEqual([])
    expect(new Set(FOUNDERS.map(({ town }) => town)).size).toBe(12)
  })

  it('has each town once, somewhere on the earth', () => {
    expect(new Set(TOWNS.map(({ id }) => id)).size).toBe(TOWNS.length)
    expect(TOWNS.length).toBeGreaterThan(200)
    expect(TOWNS.filter(({ lat, lon }) => !(Math.abs(lat) < 70 && Math.abs(lon) <= 180))).toEqual([])
  })

  it('knows how far apart they are', () => {
    const far = howFar(townById('leeds')!, townById('inverness')!)
    expect(far).toBeGreaterThan(400)
    expect(far).toBeLessThan(460)
  })
})
