import type { ClueState, Person, Seating, Wedding } from '../types'
import { clueHolds, peopleIn } from './clue-holds'
import { seatsBetween } from './neighbours'

/** How a wedding opens: the couple in chairs 0 and 1, and anyone the very first wedding seats for you. */
export function openingSeating(wedding: Wedding): Seating {
  const seating: Seating = { [wedding.couple[0]]: 0, [wedding.couple[1]]: 1 }
  for (const person of wedding.seated ?? [])
    seating[person] = wedding.answer.indexOf(person)
  return seating
}

/** Everyone in the chair the answer gives them. */
export function finishedSeating(wedding: Pick<Wedding, 'answer'>): Seating {
  return Object.fromEntries(wedding.answer.map((person, chair) => [person, chair]))
}

export function whoIsIn(seating: Seating, chair: number): Person | undefined {
  const people = Object.keys(seating) as Person[]
  return people.find(person => seating[person] === chair)
}

/** The couple are already seated and cannot be moved, nor can anyone take their chairs. */
export function isCouple(wedding: Wedding, person: Person): boolean {
  return wedding.couple.includes(person)
}

function isCouplesChair(chair: number): boolean {
  return chair === 0 || chair === 1
}

/**
 * Puts a guest in a chair. If somebody is there the two swap: the other one takes the chair this guest came from, or
 * stands up if this guest was standing. Dragging and tapping both come through here, so they always do the same thing.
 * Gives back the same seating when nothing changes.
 */
export function seat(wedding: Wedding, seating: Seating, person: Person, chair: number): Seating {
  const from = seating[person]
  if (isCouple(wedding, person) || isCouplesChair(chair) || from === chair)
    return seating

  const next: Seating = { ...seating }
  const sitting = whoIsIn(seating, chair)
  if (sitting !== undefined) {
    if (from === undefined)
      delete next[sitting]
    else
      next[sitting] = from
  }
  next[person] = chair
  return next
}

/** Sends a guest back to stand with the others. */
export function standUp(wedding: Wedding, seating: Seating, person: Person): Seating {
  if (isCouple(wedding, person) || seating[person] === undefined)
    return seating
  const next: Seating = { ...seating }
  delete next[person]
  return next
}

export function whoIsStanding(wedding: Wedding, seating: Seating): Person[] {
  return wedding.guests.filter(person => seating[person] === undefined)
}

export function clueStates(wedding: Wedding, seating: Seating): ClueState[] {
  return wedding.clues.map(clue => clueHolds(clue, seating, wedding))
}

export function isFull(wedding: Wedding, seating: Seating): boolean {
  return whoIsStanding(wedding, seating).length === 0
}

/** Every chair full and every clue met. There is only ever one way to do it. */
export function isSolved(wedding: Wedding, seating: Seating): boolean {
  return isFull(wedding, seating) && clueStates(wedding, seating).every(state => state === 'yes')
}

/** Two chairs with a red zigzag between them: neighbours who should not be. */
export interface Clash { chairs: [number, number], people: [Person, Person] }

export function clashes(wedding: Wedding, seating: Seating): Clash[] {
  const found: Clash[] = []
  for (const clue of wedding.clues) {
    if (clue.kind !== 'apart' || clueHolds(clue, seating, wedding) !== 'no')
      continue
    found.push({ chairs: [seating[clue.a]!, seating[clue.b]!], people: [clue.a, clue.b] })
  }
  return found
}

/** Everybody in a broken clue, clashing or simply in the wrong place. */
export function unhappyPeople(wedding: Wedding, seating: Seating): Person[] {
  const unhappy = new Set<Person>()
  for (const clue of wedding.clues) {
    if (clueHolds(clue, seating, wedding) !== 'no')
      continue
    for (const person of peopleIn(clue))
      unhappy.add(person)
  }
  return [...unhappy]
}

/** Which clues are about a person, by their place in the list. */
export function cluesAbout(wedding: Wedding, person: Person): number[] {
  return wedding.clues.flatMap((clue, index) => peopleIn(clue).includes(person) ? [index] : [])
}

/** Who is in the next chair on either side. */
export function sittingNextTo(wedding: Pick<Wedding, 'seats'>, seating: Seating, chair: number): Person[] {
  const people = Object.keys(seating) as Person[]
  return people
    .filter(person => seatsBetween(seating[person]!, chair, wedding.seats) === 1)
    .sort((a, b) => seating[a]! - seating[b]!)
}
