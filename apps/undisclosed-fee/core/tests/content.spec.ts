import type { ContentBundle } from '../src/content'
import { describe, expect, it } from 'vitest'
import { personShort, sayNames, validateContent } from '../src/content'
import { football } from '../src/editions/football'

const people = [
  { id: 'a', name: 'Alan Shearer', aliases: ['Shearer'], kind: 'player' as const, fame: 98 },
  { id: 'b', name: 'Hakan Şükür', aliases: [], kind: 'player' as const, fame: 40 },
]
const question = (id: string) => ({ id, prompt: 'Name a…', topic: 'premier-league' as const, answerType: 'player' as const, answers: [{ person: 'a', share: 0.4 }] })

describe('content', () => {
  it('accepts a sound bundle', () => {
    const bundle: ContentBundle = { people, questions: ['1', '2', '3', '4', '5'].map(question), matchdays: [{ slot: 1, questions: ['1', '2', '3', '4', '5'] }] }
    expect(validateContent(bundle, football)).toEqual([])
  })

  it('finds broken references, reuse and bad shares', () => {
    const bad = { ...question('1'), answers: [{ person: 'zz', share: 0.7 }, { person: 'a', share: 0.5 }] }
    const bundle: ContentBundle = { people, questions: [bad, question('2')], matchdays: [{ slot: 1, questions: ['1', '2'] }, { slot: 2, questions: ['2', '9', '2', '2', '2'] }] }
    const problems = validateContent(bundle, football).join('\n')
    expect(problems).toMatch(/unknown person zz/)
    expect(problems).toMatch(/more than 1/)
    expect(problems).toMatch(/matchday 1 has 2 questions/)
    expect(problems).toMatch(/unknown question 9/)
    expect(problems).toMatch(/more than one matchday/)
  })

  it('says two answers that share a short name in full, and the rest by their short name', () => {
    const hills = [{ id: 'damon', name: 'Damon Hill', aliases: [], kind: 'player' as const, fame: 80 }, { id: 'graham', name: 'Graham Hill', aliases: [], kind: 'player' as const, fame: 70 }, { id: 'senna', name: 'Ayrton Senna', aliases: [], kind: 'player' as const, fame: 90 }]
    const known = new Map(hills.map(p => [p.id, p]))
    expect(Object.fromEntries(sayNames(known, ['damon', 'graham', 'senna', 'damon', null]))).toEqual({ damon: 'Damon Hill', graham: 'Graham Hill', senna: 'Senna' })
    expect(Object.fromEntries(sayNames(known, ['damon', 'senna']))).toEqual({ damon: 'Hill', senna: 'Senna' })
    // Shared short names are no reason to refuse content: the league screens tell them apart.
    const both = { ...question('1'), answers: [{ person: 'damon', share: 0.3 }, { person: 'graham', share: 0.2 }] }
    expect(validateContent({ people: [...people, ...hills], questions: [both], matchdays: [] }, football)).toEqual([])
  })

  it('takes dated matchdays, one to a date', () => {
    const five = ['1', '2', '3', '4', '5']
    const questions = [...five, '6', '7', '8', '9', '10'].map(question)
    const dated: ContentBundle = { people, questions, matchdays: [{ day: '2027-01-02', questions: five }] }
    expect(validateContent(dated, football)).toEqual([])
    const bad: ContentBundle = { people, questions, matchdays: [{ day: '2027-02-30', questions: five }, { day: '2027-02-30', slot: 1, questions: ['6', '7', '8', '9', '10'] }] }
    const problems = validateContent(bad, football).join('\n')
    expect(problems).toMatch(/not a date/)
    expect(problems).toMatch(/not both/)
    expect(problems).toMatch(/listed twice/)
  })

  it('says a person the way fans do', () => {
    expect(personShort(people[0]!)).toBe('Shearer')
    expect(personShort(people[1]!)).toBe('Şükür')
  })

  it('keeps surname particles and drops a Jr.', () => {
    expect(personShort({ name: 'Duhan van der Merwe', aliases: [] })).toBe('van der Merwe')
    expect(personShort({ name: 'Faf de Klerk', aliases: [] })).toBe('de Klerk')
    expect(personShort({ name: 'Pedro de la Rosa', aliases: [] })).toBe('de la Rosa')
    expect(personShort({ name: 'Nelson Piquet Jr.', aliases: [] })).toBe('Piquet')
  })

  it('says a team or circuit whole, by its first alias if it has one', () => {
    const roles = [{ id: 'team', sayWhole: true }, { id: 'circuit', sayWhole: true }]
    expect(personShort({ name: 'Red Bull', aliases: [], kind: 'team' }, roles)).toBe('Red Bull')
    expect(personShort({ name: 'Autodromo Nazionale Monza', aliases: ['Monza'], kind: 'circuit' }, roles)).toBe('Monza')
    expect(personShort({ name: 'Lewis Hamilton', aliases: [], kind: 'driver' }, roles)).toBe('Hamilton')
  })
})
