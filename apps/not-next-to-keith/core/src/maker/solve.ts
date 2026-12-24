import type { Room } from '../rules/clue-holds'
import type { Clue, Person, Seating, Wedding } from '../types'
import { clueHolds, peopleIn } from '../rules/clue-holds'

/** The parts of a wedding that decide its answer. */
export type Puzzle = Room & Pick<Wedding, 'couple' | 'guests'> & { clues: readonly Clue[] }

/** The guest in the most clues goes first, because they rule out the most chairs. */
function busiestFirst(puzzle: Puzzle): Person[] {
  const mentions = (person: Person) => puzzle.clues.filter(clue => peopleIn(clue).includes(person)).length
  return [...puzzle.guests].sort((a, b) => mentions(b) - mentions(a))
}

/**
 * Finds the answers to a wedding, up to `stopAt` of them. It tries each guest in each free chair and backs out the
 * moment any clue says no. Two is enough to know a wedding is no good, so it stops there.
 */
export function solve(puzzle: Puzzle, stopAt = 2): Person[][] {
  const guests = busiestFirst(puzzle)
  const cluesAbout = guests.map(guest => puzzle.clues.filter(clue => peopleIn(clue).includes(guest)))
  const seating: Seating = {}
  const whoIsIn: Array<Person | undefined> = Array.from({ length: puzzle.seats })
  const answers: Person[][] = []

  // Everybody gets a place in the record up front. Adding and removing them as it goes is many times slower.
  for (const guest of guests)
    seating[guest] = undefined
  for (const [chair, person] of puzzle.couple.entries()) {
    seating[person] = chair
    whoIsIn[chair] = person
  }

  function seatFrom(place: number) {
    if (place === guests.length) {
      answers.push([...whoIsIn] as Person[])
      return
    }
    const guest = guests[place]
    for (let chair = 0; chair < puzzle.seats && answers.length < stopAt; chair++) {
      if (whoIsIn[chair] !== undefined)
        continue
      seating[guest] = chair
      whoIsIn[chair] = guest
      const isPossible = cluesAbout[place].every(clue => clueHolds(clue, seating, puzzle) !== 'no')
      if (isPossible)
        seatFrom(place + 1)
      seating[guest] = undefined
      whoIsIn[chair] = undefined
    }
  }

  seatFrom(0)
  return answers
}

export function hasOneAnswer(puzzle: Puzzle): boolean {
  return solve(puzzle).length === 1
}
