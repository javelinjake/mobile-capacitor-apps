import { describe, expect, it } from 'vitest'
import { crewAgeFrom, crewMotto, crewName, DEFAULT_CONFIG, hasBlockedWord, isGameRuleError } from '../src'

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

describe('crew names and mottos', () => {
  const refused = (run: () => unknown) => {
    try {
      run()
      return null
    }
    catch (error) {
      return isGameRuleError(error) ? error.code : 'other'
    }
  }

  it('refuse a rude word with a message the player can read', () => {
    expect(refused(() => crewName(rot13('Shpx Pebj'), DEFAULT_CONFIG))).toBe('crew-words')
    expect(refused(() => crewMotto(rot13('jr ner nyy gjngf'), DEFAULT_CONFIG))).toBe('crew-words')
    expect(crewName('Scunthorpe Crew', DEFAULT_CONFIG)).toBe('Scunthorpe Crew')
    expect(crewMotto('  Up the   Rovers ', DEFAULT_CONFIG)).toBe('Up the Rovers')
  })
})

describe('the club age to join a crew', () => {
  const HOUR = 3_600_000
  it('opens a day after founding, and at once for a club from before founding times were kept', () => {
    expect(crewAgeFrom(0, 23 * HOUR, DEFAULT_CONFIG)).toBe(24 * HOUR)
    expect(crewAgeFrom(0, 24 * HOUR, DEFAULT_CONFIG)).toBeNull()
    expect(crewAgeFrom(null, 0, DEFAULT_CONFIG)).toBeNull()
  })
})
