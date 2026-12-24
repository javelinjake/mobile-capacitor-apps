import { describe, expect, it } from 'vitest'
import { clashes, cluesAbout, clueStates, isFull, isSolved, openingSeating, seat, sittingNextTo, standUp, unhappyPeople, whoIsStanding } from '../src'
import { FIRST } from '../src/maker'
import { seated, TODAY } from './test-helpers'

const start = openingSeating(TODAY)

describe('opening a wedding', () => {
  // The couple are at the top before anybody touches anything.
  it('seats the couple and nobody else', () => {
    expect(start).toEqual({ priya: 0, tom: 1 })
    expect(whoIsStanding(TODAY, start)).toEqual(TODAY.guests)
  })

  // The very first wedding leaves one thing to do.
  it('leaves only Keith standing at the first wedding', () => {
    expect(whoIsStanding(FIRST, openingSeating(FIRST))).toEqual(['keith'])
  })
})

describe('seating a guest', () => {
  // The most common move: dropping somebody onto somebody else.
  it('swaps two seated guests', () => {
    const before = { ...start, keith: 3, jean: 5 }
    expect(seat(TODAY, before, 'keith', 5)).toEqual({ ...start, keith: 5, jean: 3 })
  })

  // Whoever was there has nowhere to go but back with the others.
  it('stands the other one up when this one was standing', () => {
    const before = { ...start, jean: 5 }
    expect(seat(TODAY, before, 'keith', 5)).toEqual({ ...start, keith: 5 })
  })

  // The couple look like everybody else, so the rules have to hold them still, not the drawing.
  it('never moves the couple, or puts anybody in their chairs', () => {
    expect(seat(TODAY, start, 'priya', 4)).toBe(start)
    expect(seat(TODAY, start, 'keith', 0)).toBe(start)
    expect(seat(TODAY, start, 'keith', 1)).toBe(start)
    expect(standUp(TODAY, start, 'tom')).toBe(start)
  })

  // Nothing changed, so nothing is redrawn or counted.
  it('gives back the same seating when a guest is put where they are', () => {
    const before = { ...start, keith: 3 }
    expect(seat(TODAY, before, 'keith', 3)).toBe(before)
  })

  it('sends a guest back to stand with the others', () => {
    expect(standUp(TODAY, { ...start, keith: 3 }, 'keith')).toEqual(start)
  })
})

describe('knowing when it is done', () => {
  // Every chair full and every clue met.
  it('is solved by the answer in the file', () => {
    const answer = seated(TODAY.answer)
    expect(isSolved(TODAY, answer)).toBe(true)
    expect(clueStates(TODAY, answer)).not.toContain('no')
  })

  // A full table is not enough.
  it('is not solved by a full table with a broken clue', () => {
    const wrong = seated(['priya', 'tom', 'mo', 'nan', 'keith', 'jean', 'dev', 'sofia'])
    expect(isFull(TODAY, wrong)).toBe(true)
    expect(isSolved(TODAY, wrong)).toBe(false)
  })
})

describe('clashes', () => {
  // Keith in 4 and Jean in 5: side by side, so a zigzag goes between them.
  it('draws a zigzag between neighbours who should not be', () => {
    const seating = { ...start, keith: 4, jean: 5 }
    expect(clashes(TODAY, seating)).toEqual([{ chairs: [4, 5], people: ['keith', 'jean'] }])
    expect(unhappyPeople(TODAY, seating)).toEqual(['keith', 'jean'])
  })

  // Keith by the kitchen breaks a clue, but there is nobody to draw a zigzag to.
  it('has unhappy people without a zigzag', () => {
    const seating = { ...start, keith: 5 }
    expect(clashes(TODAY, seating)).toEqual([])
    expect(unhappyPeople(TODAY, seating)).toEqual(['keith'])
  })
})

describe('looking round the table', () => {
  // Nan's two clues are the ones outlined in the design.
  it('finds the clues about one guest', () => {
    expect(cluesAbout(TODAY, 'nan')).toEqual([1, 3])
  })

  // The last chair is next to the first.
  it('finds who is on either side, across the join', () => {
    expect(sittingNextTo(TODAY, { ...start, sofia: 7, dev: 6 }, 7)).toEqual(['priya', 'dev'])
  })
})
