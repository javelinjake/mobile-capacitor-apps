import { describe, expect, it } from 'vitest'
import { foldName } from '../src/search/fold'
import { createSuggester, suggest } from '../src/search/suggest'

describe('foldName', () => {
  it('takes accents off and reads punctuation as spaces', () => {
    expect(foldName('N\'Golo Kanté')).toBe('n golo kante')
    expect(foldName('  Müller-Wohlfahrt  ')).toBe('muller wohlfahrt')
    expect(foldName('Martin Ødegaard')).toBe('martin odegaard')
    expect(foldName('Weiß')).toBe('weiss')
    expect(foldName('Ærø')).toBe('aero')
    expect(foldName('Łukasz Fabiański')).toBe('lukasz fabianski')
    expect(foldName('Đorđević')).toBe('dordevic')
    expect(foldName('J. Smith')).toBe('j smith')
    expect(foldName('O’Neill')).toBe('o neill')
  })
})

interface Player { name: string, aliases?: string[], fame: number }

const players: Player[] = [
  { name: 'Kevin Phillips', aliases: ['Super Kev'], fame: 60 },
  { name: 'Kevin Keegan', fame: 90 },
  { name: 'Kevin De Bruyne', fame: 95 },
  { name: 'Phil Neville', fame: 50 },
  { name: 'Martin Ødegaard', fame: 80 },
  { name: 'Ian Rush', fame: 70 },
  { name: 'Ian Wright', fame: 70 },
  { name: 'Ian Harte', fame: 40 },
]
const options = { terms: (p: Player) => [p.name, ...(p.aliases ?? [])], weight: (p: Player) => p.fame }
const names = (query: string, extra = {}) => suggest(players, query, { ...options, ...extra }).map(p => p.name)

describe('suggest', () => {
  it('waits for three characters', () => {
    expect(names('ke')).toEqual([])
    expect(names('ke', { minChars: 2 })).not.toEqual([])
  })

  it('matches the start of the name or of any word, by fame', () => {
    expect(names('kev')).toEqual(['Kevin De Bruyne', 'Kevin Keegan', 'Kevin Phillips'])
    expect(names('phil')).toEqual(['Kevin Phillips', 'Phil Neville'])
    expect(names('evin')).toEqual([])
  })

  it('folds the query and the names alike', () => {
    expect(names('odeg')).toEqual(['Martin Ødegaard'])
    expect(names('ØDEGÅ')).toEqual(['Martin Ødegaard'])
  })

  it('matches across word starts', () => {
    expect(names('kev phi')).toEqual(['Kevin Phillips'])
    expect(names('kevin de b')).toEqual(['Kevin De Bruyne'])
    expect(names('phi kev')).toEqual([])
  })

  it('matches aliases', () => {
    expect(names('super')).toEqual(['Kevin Phillips'])
  })

  it('breaks ties by the shorter name, then alphabetically, and caps the list', () => {
    expect(names('ian')).toEqual(['Ian Rush', 'Ian Wright', 'Ian Harte'])
    expect(names('ian', { limit: 2 })).toEqual(['Ian Rush', 'Ian Wright'])
  })

  it('is fast enough for every keystroke over 20,000 names', () => {
    const many = Array.from({ length: 20_000 }, (_, i) => ({ name: `Player${i} Surname${i % 977}`, fame: i % 100 }))
    const lookup = createSuggester(many, { terms: p => [p.name], weight: p => p.fame })
    const started = performance.now()
    for (const query of ['sur', 'surn', 'surna', 'surname9', 'zzz', 'player1 sur'])
      lookup(query)
    expect(performance.now() - started).toBeLessThan(500)
    expect(lookup('player19999')).toHaveLength(1)
  })
})
