import type { Clue, Person } from '../src'
import { describe, expect, it } from 'vitest'
import { readWeddings } from '../scripts/files'
import { AFTER_LINES, canMarry, FEATURE_IDS, FEUD_IDS, GAME, lineAfter, PAIR_KINDS, PAIR_WORDING, PEOPLE_IDS, PIECE_AFTER, piecesFound, PLACE_KINDS, PLACE_WORDING, plainMeaning, sameClue, STORIES, storyAbout, waysToSay, weddingsToNextPiece } from '../src'
import { TODAY, weddingWith } from './test-helpers'

describe('clue wording', () => {
  // Six versions of each kind, so nobody hears the same line twice in a week.
  it('has at least six ways to say each kind of clue', () => {
    for (const kind of PAIR_KINDS)
      expect(PAIR_WORDING[kind].length, kind).toBeGreaterThanOrEqual(6)
    for (const kind of PLACE_KINDS) {
      for (const feature of FEATURE_IDS)
        expect(PLACE_WORDING[kind][feature].length, `${kind} ${feature}`).toBeGreaterThanOrEqual(6)
    }
  })

  // The longest names still have to leave something that fits on a line.
  it('always has a version that fits, for any two people', () => {
    for (const a of PEOPLE_IDS) {
      for (const b of PEOPLE_IDS.filter(other => other !== a)) {
        for (const kind of PAIR_KINDS)
          expect(waysToSay({ kind, a, b }).general.length, `${kind} ${a} ${b}`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  // Every line that can be said is short enough and has its names filled in.
  it('never goes over a line or leaves a gap', () => {
    const clues: Clue[] = [{ kind: 'apart', a: 'keith', b: 'jean' }, { kind: 'opposite', a: 'dev', b: 'mo' }, { kind: 'atFeature', a: 'tony', feature: 'door' }]
    for (const words of clues.flatMap(clue => Object.values(waysToSay(clue)).flat())) {
      expect(words.length).toBeLessThanOrEqual(GAME.clueLength)
      expect(words).not.toMatch(/[{}]/)
    }
  })

  // The jokes can be read two ways. This version cannot.
  it('has a plain version of every kind', () => {
    expect(plainMeaning({ kind: 'apart', a: 'keith', b: 'jean' })).toBe('Keith and Jean are not in neighbouring chairs.')
    expect(plainMeaning({ kind: 'leftOf', a: 'sofia', b: 'dev' })).toBe('Sofia is in the next chair clockwise from Dev.')
    expect(plainMeaning({ kind: 'notAtFeature', a: 'keith', feature: 'kitchen' })).toBe('Keith is not in a chair near the kitchen.')
  })

  // "Keith and Jean apart" is "Jean and Keith apart", but left of is not the same the other way round.
  it('knows when two clues say the same thing', () => {
    expect(sameClue({ kind: 'apart', a: 'keith', b: 'jean' }, { kind: 'apart', a: 'jean', b: 'keith' })).toBe(true)
    expect(sameClue({ kind: 'leftOf', a: 'mo', b: 'nan' }, { kind: 'leftOf', a: 'nan', b: 'mo' })).toBe(false)
    expect(sameClue({ kind: 'atFeature', a: 'nan', feature: 'cake' }, { kind: 'atFeature', a: 'nan', feature: 'door' })).toBe(false)
  })
})

describe('who can marry', () => {
  // Keith and Nan stay single, and nobody marries into their own feud.
  it('keeps feuds, Keith and Nan out of the couple', () => {
    expect(canMarry('priya', 'tom')).toBe(true)
    expect(canMarry('keith', 'priya')).toBe(false)
    expect(canMarry('tom', 'nan')).toBe(false)
    expect(canMarry('mo', 'dev')).toBe(false)
    expect(canMarry('ray', 'bev')).toBe(false)
  })
})

describe('family stories', () => {
  it('has five feuds of five pieces, each with its own id', () => {
    const pieces = FEUD_IDS.flatMap(id => STORIES[id].pieces)
    expect(FEUD_IDS).toHaveLength(5)
    expect(new Set(pieces.map(piece => piece.id)).size).toBe(25)
  })

  // The first piece comes at once and the last takes nine weddings.
  it('finds pieces at the right weddings', () => {
    expect([0, 1, 2, 3, 4, 6, 9, 50].map(piecesFound)).toEqual([0, 1, 2, 2, 3, 4, 5, 5])
    expect(weddingsToNextPiece(4)).toBe(2)
    expect(weddingsToNextPiece(PIECE_AFTER.at(-1)!)).toBe(0)
  })

  it('finds somebody’s own feud', () => {
    expect(storyAbout('jean')?.title).toBe('The trouble with Keith')
    expect(storyAbout('tom')).toBeUndefined()
  })
})

describe('the line after a wedding', () => {
  it('has at least sixty of them', () => {
    expect(AFTER_LINES.length).toBeGreaterThanOrEqual(60)
  })

  // The example in the spec: Nan ends up between Keith and Jean.
  it('gives Nan her line when she is between Keith and Jean', () => {
    expect(lineAfter(TODAY)).toEqual({ by: 'nan', says: 'I’ll sit between them. I’ve done it since 2009.' })
  })

  // Whoever was in the last couple can turn up as a guest and mention it.
  it('lets last time’s couple mention it', () => {
    const people: Person[] = ['tony', 'pat', 'marcus', 'keith', 'chloe', 'ray']
    const wedding = weddingWith({ id: 'x', seats: 6, couple: ['tony', 'pat'], guests: people.slice(2), answer: people })
    const lines = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => lineAfter({ ...wedding, id }, ['chloe', 'sofia']))
    expect(lines.some(line => line.by === 'chloe')).toBe(true)
  })

  // Nobody can speak who was not there, at any wedding that ships.
  it('is always said by somebody at the table', () => {
    for (const wedding of [...readWeddings('daily-2027.json'), ...readWeddings('archive.json')])
      expect(wedding.answer).toContain(lineAfter(wedding).by)
  })
})
