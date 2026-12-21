import { describe, expect, it } from 'vitest'
import { foldText, highlightMatches } from '../../src/highlight'

const marked = (label: string, query: string) => highlightMatches(label, query).filter(part => part.match).map(part => part.text)

describe('foldText', () => {
  it('drops case and accents', () => {
    expect(foldText('Mesut Özil')).toBe('mesut ozil')
    expect(foldText('PIRÈS')).toBe('pires')
  })

  it('folds letters NFD cannot split, and leaves punctuation alone', () => {
    expect(foldText('Ødegaard')).toBe('odegaard')
    expect(foldText('N\'Golo')).toBe('n\'golo')
  })
})

describe('highlightMatches', () => {
  it('marks the typed part, ignoring case', () => {
    expect(highlightMatches('Kevin Phillips', 'kev')).toEqual([
      { text: 'Kev', match: true },
      { text: 'in Phillips', match: false },
    ])
  })

  it('ignores accents both ways and keeps the original characters', () => {
    expect(marked('Mesut Özil', 'ozil')).toEqual(['Özil'])
    expect(marked('Robert Pires', 'pirès')).toEqual(['Pires'])
  })

  it('handles a decomposed accent in the label', () => {
    expect(marked('Pirès', 'pires')).toEqual(['Pirès'])
  })

  it('maps a letter that folds to two back to the one it came from', () => {
    expect(marked('Martin Ødegaard', 'odeg')).toEqual(['Ødeg'])
    expect(marked('Weiß', 'weiss')).toEqual(['Weiß'])
  })

  it('marks each word of the query wherever it appears', () => {
    expect(marked('Kevin De Bruyne', 'de kev')).toEqual(['Kev', 'De'])
  })

  it('marks nothing for an empty query', () => {
    expect(highlightMatches('Kane', '  ')).toEqual([{ text: 'Kane', match: false }])
  })
})
