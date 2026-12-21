import { validateContent } from '@ld/undisclosed-fee-core'
import { football } from '@ld/undisclosed-fee-core/editions/football'
import { describe, expect, it } from 'vitest'
import { seedContent } from '../src'

describe('seed content', () => {
  it('passes the import checks', () => {
    expect(validateContent(seedContent, football)).toEqual([])
  })

  it('has five matchdays of five', () => {
    expect(seedContent.matchdays.map(day => day.slot).sort()).toEqual([1, 2, 3, 4, 5])
    expect(seedContent.questions).toHaveLength(25)
  })

  it('keeps every answer findable by three typed letters', () => {
    const names = seedContent.people.map(person => person.name)
    expect(names.every(name => name.trim().length >= 3)).toBe(true)
  })
})
