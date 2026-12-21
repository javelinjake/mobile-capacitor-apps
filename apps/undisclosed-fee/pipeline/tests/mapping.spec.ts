import { describe, expect, it } from 'vitest'
import { clubName, isSeniorTeam, LOAN_VALUES, managed, people, playedFor, playedForCountry } from '../src/packs/football/sources/wikidata/mapping'

describe('wikidata mapping', () => {
  it('drops youth, reserve, B and women\'s sides', () => {
    for (const team of ['England national under-21 football team', 'Arsenal F.C. Under-23s and Academy', 'FC Barcelona B', 'Real Madrid Castilla Juvenil A youth', 'Liverpool F.C. Reserves', 'Arsenal W.F.C. women', 'Bayern Munich II'])
      expect(isSeniorTeam(team), team).toBe(false)
    for (const team of ['Arsenal F.C.', 'Boca Juniors', 'Olympique de Marseille', 'Sheffield Wednesday F.C.', 'AFC Bournemouth'])
      expect(isSeniorTeam(team), team).toBe(true)
  })

  it('says a club as a fan does', () => {
    expect(clubName('Manchester United F.C.')).toBe('Manchester United')
    expect(clubName('AFC Bournemouth')).toBe('Bournemouth')
  })

  it('marks loans and folds the rows of one spell', () => {
    const loan = [...LOAN_VALUES][0]!
    const facts = playedFor([
      { person: 'Q1', start: '2001-01-01T00:00:00Z', apps: '4', acquisition: loan },
      { person: 'Q1', start: '2001-01-01T00:00:00Z', end: '2001-06-01T00:00:00Z' },
      { person: 'Q1' },
      { person: 'Q2' },
    ], 'Q9')
    expect(facts).toHaveLength(2)
    expect(facts[0]).toMatchObject({ relation: 'played_for', startYear: 2001, endYear: 2001, qualifiers: { loan: true, appearances: 4 } })
    expect(facts[1]).toMatchObject({ subject: { externalId: 'Q2' }, qualifiers: {} })
  })

  it('keeps national teams apart from clubs', () => {
    expect(playedForCountry([{ person: 'Q1' }], 'Q21')[0]).toMatchObject({ relation: 'played_for_country', object: { externalId: 'Q21' } })
    expect(managed([{ person: 'Q1', club: 'Q9' }])[0]).toMatchObject({ relation: 'managed' })
  })

  it('calls a country what fans call it', () => {
    const found = people([{ person: 'Q1', label: 'One', citizen: 'Q29999|Q55|Q174193' }])
    expect(found.facts.map(f => f.object.externalId)).toEqual(['Q55'])
  })

  it('takes nationality from the country played for, else citizenship but never the United Kingdom', () => {
    const found = people([
      { person: 'Q1', label: 'One', sport: 'Q21', citizen: 'Q145', birth: '1970-08-13T00:00:00Z', article: 'One', sitelinks: '40' },
      { person: 'Q2', label: 'Two', citizen: 'Q145|Q27', birth: '1970-00-00T00:00:00Z' },
    ])
    expect(found.facts.map(f => `${f.subject.externalId} ${f.object.externalId}`)).toEqual(['Q1 Q21', 'Q2 Q27'])
    expect(found.entities[0]).toMatchObject({ birthDate: '1970-08-13', meta: { article: 'One', sitelinks: 40 } })
    expect(found.entities[1]!.birthDate).toBeUndefined()
  })
})
