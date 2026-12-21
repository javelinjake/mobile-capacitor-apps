import type { ContentBundle } from '../src/content'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG as config } from '../src/config'
import { personShort, validateContent } from '../src/content'

const people = [
  { id: 'a', name: 'Alan Shearer', aliases: ['Shearer'], kind: 'player' as const, fame: 98 },
  { id: 'b', name: 'Hakan Şükür', aliases: [], kind: 'player' as const, fame: 40 },
]
const question = (id: string) => ({ id, prompt: 'Name a…', topic: 'premier-league' as const, answerType: 'player' as const, answers: [{ person: 'a', share: 0.4 }] })

describe('content', () => {
  it('accepts a sound bundle', () => {
    const bundle: ContentBundle = { people, questions: ['1', '2', '3', '4', '5'].map(question), matchdays: [{ slot: 1, questions: ['1', '2', '3', '4', '5'] }] }
    expect(validateContent(bundle, config)).toEqual([])
  })

  it('finds broken references, reuse and bad shares', () => {
    const bad = { ...question('1'), answers: [{ person: 'zz', share: 0.7 }, { person: 'a', share: 0.5 }] }
    const bundle: ContentBundle = { people, questions: [bad, question('2')], matchdays: [{ slot: 1, questions: ['1', '2'] }, { slot: 2, questions: ['2', '9', '2', '2', '2'] }] }
    const problems = validateContent(bundle, config).join('\n')
    expect(problems).toMatch(/unknown person zz/)
    expect(problems).toMatch(/more than 1/)
    expect(problems).toMatch(/matchday 1 has 2 questions/)
    expect(problems).toMatch(/unknown question 9/)
    expect(problems).toMatch(/more than one matchday/)
  })

  it('says a person the way fans do', () => {
    expect(personShort(people[0]!)).toBe('Shearer')
    expect(personShort(people[1]!)).toBe('Şükür')
  })
})
