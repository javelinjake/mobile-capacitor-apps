import type { Fact, Thing } from '../src/templates/facts'
import { describe, expect, it } from 'vitest'
import { footballPack } from '../src/packs/football'
import { factTemplates } from '../src/packs/football/templates'
import { LIST_TEMPLATES } from '../src/packs/football/templates/lists'
import { factCandidates } from '../src/steps/generate'
import { indexFacts } from '../src/templates/facts'
import { relevanceFrom } from '../src/templates/types'

const thing = (id: string, kind: string, name: string, meta: Record<string, unknown> = {}): Thing => ({ id, kind, name, fame: 90, meta })
let next = 0
const fact = (subject: string, relation: string, object: string, start: number | null = 2000, end: number | null = 2004, qualifiers: Record<string, unknown> = {}): Fact => ({ id: ++next, subject, relation, object, start, end, qualifiers })

const people = ['a', 'b', 'c', 'd', 'e', 'f']
const facts = indexFacts(
  [
    ...people.map(id => thing(id, 'person', id.toUpperCase())),
    thing('north', 'club', 'Northtown', { loaded: true, nation: 'Q21' }),
    thing('south', 'club', 'Southport', { loaded: true, nation: 'Q21' }),
    thing('far', 'club', 'Farland', {}),
    thing('england', 'country', 'England', { externalId: 'Q21' }),
    thing('ireland', 'country', 'Ireland'),
    thing('top', 'league', 'Premier League'),
    ...[1, 2, 3, 4, 5].map(n => thing(`g${n}`, 'stadium', `Ground ${n}`)),
    ...[1, 2, 3, 4, 5].map(n => thing(`k${n}`, 'club', `Club ${n}`)),
  ],
  [
    ...people.map(p => fact(p, 'played_for', 'north', 1991, 1995, { appearances: 150 })),
    ...people.map(p => fact(p, 'played_for', 'south', 1996, 1997, { appearances: p === 'f' ? 0 : 12 })),
    ...people.map(p => fact(p, 'nationality', 'ireland')),
    ...people.map(p => fact(p, 'played_for_country', 'england')),
    ...people.map(p => fact(p, 'managed', 'north', 1990, 1991)),
    fact('a', 'managed', 'south', 1930, null),
    ...[1, 2, 3, 4, 5].map(n => fact('a', 'managed', `k${n}`)),
    ...[1, 2, 3, 4, 5].flatMap(n => [fact(`k${n}`, 'in_league', 'top'), fact(`k${n}`, 'home_ground', `g${n}`, null, null)]),
  ],
)
const candidates = factCandidates(footballPack, facts)
const of = (template: string) => candidates.filter(c => c.templateId === template)
const who = (template: string, at = 0) => of(template)[at]!.answers.map(a => a.entityId).sort().join('')

describe('templates', () => {
  it('there is a prompt for each of the fourteen', () => {
    expect(factTemplates.length + Object.keys(LIST_TEMPLATES).length).toBeGreaterThanOrEqual(14)
  })

  it('played for both, once a pair, leaving out whoever never played', () => {
    expect(of('played-for-both')).toHaveLength(1)
    expect(of('played-for-both')[0]).toMatchObject({ prompt: 'Name a player who played for both Northtown and Southport', topic: '90s-football' })
    expect(who('played-for-both')).toBe('abcde')
    // The weaker of the two ties.
    expect(of('played-for-both')[0]!.answers[0]!.relevance).toBe(2)
  })

  it('nationality at a club, never asked about England', () => {
    expect(of('nationality-at-club').map(c => c.prompt)).toContain('Name a player from Ireland who has played for Northtown')
    expect(of('nationality-at-club').every(c => !c.prompt.includes('from England'))).toBe(true)
  })

  it('england internationals of a club', () => {
    expect(who('capped-and-club')).toBe('abcdef')
  })

  it('managers of a club since a year', () => {
    expect(of('managed-club').map(c => c.prompt)).toEqual(['Name a manager of Northtown since 1980'])
  })

  it('does not count an old spell with no end as recent', () => {
    expect(of('managed-club').some(c => c.prompt.includes('Southport'))).toBe(false)
  })

  it('clubs a manager has managed', () => {
    expect(of('manager-clubs')[0]).toMatchObject({ prompt: 'Name a club A has managed', answerKind: 'club' })
    expect(of('manager-clubs')[0]!.answers).toHaveLength(7)
  })

  it('clubs and grounds of a league', () => {
    expect(of('league-clubs')[0]!.answers).toHaveLength(5)
    expect(of('league-grounds')[0]!.answers.map(a => a.entityId).sort()).toEqual(['g1', 'g2', 'g3', 'g4', 'g5'])
  })

  it('rates how strongly a name goes with a club', () => {
    expect([250, 120, 50, 12, 3, null].map(relevanceFrom)).toEqual([5, 4, 3, 2, 1, 2])
  })
})
