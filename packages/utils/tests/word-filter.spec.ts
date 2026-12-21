import { describe, expect, it } from 'vitest'
import { hasBlockedWord } from '../src/string/word-filter'

// The words under test are written ROT13, like the filter's own lists, so this file reads clean.
function rot13(text: string) {
  return text.replace(/[a-z]/gi, (letter) => {
    const base = letter <= 'Z' ? 65 : 97
    return String.fromCharCode(((letter.charCodeAt(0) - base + 13) % 26) + base)
  })
}

describe('the word filter', () => {
  it('stops rude words, with their endings and in capitals', () => {
    for (const name of ['Shpx Gbja', 'fuvgf', 'PHAG Pebj', 'Gur Jnaxref', 'ovgpuvat'])
      expect(hasBlockedWord(rot13(name)), name).toBe(true)
  })

  it('sees through digits for letters, stretched letters and spaced-out letters', () => {
    for (const name of ['5u1g Ebiref', 'shhhhhpx', 'nffff', 'S H P X Gbja', 'f.u.v.g', 'Ovt O00offf'])
      expect(hasBlockedWord(rot13(name)), name).toBe(true)
  })

  it('stops a few slurs even inside other words', () => {
    expect(hasBlockedWord(rot13('ZlavttnPerj'))).toBe(true)
  })

  it('lets real names through', () => {
    for (const name of ['Scunthorpe United', 'Arsenal', 'Penistone Church', 'Sussex Rovers', 'Essex Crew', 'Cockermouth', 'Dickens Athletic', 'Chorlton cum Hardy', 'Grassington', 'Bass Rock', 'As Roma Fans', 'Harbour Town', 'Hartlepool', 'Middlesbrough', 'Analyse This', 'Kestrel Crew'])
      expect(hasBlockedWord(name), name).toBe(false)
  })
})
