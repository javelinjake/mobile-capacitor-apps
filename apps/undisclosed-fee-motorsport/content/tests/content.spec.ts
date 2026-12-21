import { personShort, validateContent } from '@ld/undisclosed-fee-core'
import { motorsport } from '@ld/undisclosed-fee-core/editions/motorsport'
import { describe, expect, it } from 'vitest'
import { seedContent } from '../src'

const person = (name: string) => seedContent.people.find(p => p.name === name)
const answers = (id: string) => new Set(seedContent.questions.find(q => q.id === id)!.answers.map(a => seedContent.people.find(p => p.id === a.person)!.name))

describe('seed content', () => {
  it('passes the import checks', () => {
    expect(validateContent(seedContent, motorsport)).toEqual([])
  })

  it('has eight matchdays of five', () => {
    expect(seedContent.matchdays.map(day => day.slot).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(seedContent.questions).toHaveLength(40)
  })

  it('keeps every answer findable by three typed letters', () => {
    expect(seedContent.people.every(p => p.name.trim().length >= 3)).toBe(true)
  })

  it('has all four kinds of answer', () => {
    expect(new Set(seedContent.people.map(p => p.kind))).toEqual(new Set(['driver', 'boss', 'team', 'circuit']))
  })

  it('agrees with the record books', () => {
    expect(answers('multiple-champion')).toContain('Lewis Hamilton')
    expect(answers('world-champion').size).toBeGreaterThanOrEqual(35)
    expect(answers('monaco-winner')).toContain('Ayrton Senna')
    expect(answers('british-gp-circuit')).toEqual(new Set(['Silverstone Circuit', 'Aintree Motor Racing Circuit', 'Brands Hatch Circuit']))
    expect(answers('constructors-champion')).toContain('Benetton')
    expect(answers('boss-constructors-title')).toContain('Toto Wolff')
  })

  it('leaves the Indianapolis 500 out of Grand Prix wins', () => {
    expect(answers('winner-1950s')).not.toContain('Bill Vukovich')
  })

  it('says teams and circuits whole', () => {
    expect(personShort(person('Red Bull')!, motorsport.roles)).toBe('Red Bull')
    expect(personShort(person('Autodromo Nazionale di Monza')!, motorsport.roles)).toBe('Monza')
    expect(personShort(person('Lewis Hamilton')!, motorsport.roles)).toBe('Hamilton')
  })
})
