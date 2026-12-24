import type { Person, Seating } from '../types'
import type { Puzzle } from './solve'
import { clueHolds, peopleIn } from '../rules/clue-holds'

/** One guest being pinned down to one chair, and what it took to get there. */
export interface Step {
  person: Person
  chair: number
  /** 'one chair': it is the only chair left for them. 'one guest': they are the only one left for the chair. */
  because: 'one chair' | 'one guest'
  /** The clues that settle it, the closest ones first, by their place in the list. */
  clues: number[]
  /** The chairs that were still free at that moment. */
  freeChairs: number[]
}

export interface Grade {
  /** How many times it had to guess. Anything above zero is thrown away. */
  tries: number
  /** How many times round the clues it needed. One or two is gentle, five or more is a proper sit-down. */
  rounds: number
  /** The order the guests fell into place, for the hint writer. */
  steps: Step[]
}

/**
 * Solves a wedding by crossing out chairs, the way a person would. A round is once down the clue list. When a guest is
 * pinned to a chair, the clues about them are read again straight away, because that is what anybody would do.
 */
export function grade(puzzle: Puzzle, answer: readonly Person[]): Grade {
  const solver = new CrossingOut(puzzle)
  let rounds = 0
  let tries = 0
  while (!solver.isDone()) {
    rounds++
    const learned = solver.readEveryClue()
    if (learned)
      continue
    // Stuck: this is where a person would have to guess. Give away one right answer, to see how often it happens.
    tries++
    solver.giveAway(answer)
  }
  return { tries, rounds, steps: solver.steps }
}

/** Why a chair was crossed out for somebody: the clues behind it, the closest first. */
type Reasons = Map<number, number[]>

class CrossingOut {
  readonly steps: Step[] = []
  /** The chairs each person could still be in. */
  private readonly options = new Map<Person, number[]>()
  private readonly crossedOut = new Map<Person, Reasons>()
  private readonly pinned = new Set<Person>()

  constructor(private readonly puzzle: Puzzle) {
    const chairs = Array.from({ length: puzzle.seats }, (_, chair) => chair)
    for (const [chair, person] of puzzle.couple.entries()) {
      this.options.set(person, [chair])
      this.pinned.add(person)
    }
    for (const guest of puzzle.guests) {
      this.options.set(guest, chairs.slice(2))
      this.crossedOut.set(guest, new Map())
    }
  }

  isDone(): boolean {
    return this.waiting().length === 0
  }

  /** Goes down the clue list once. True when it learned anything. */
  readEveryClue(): boolean {
    let learned = false
    for (const clueNumber of this.puzzle.clues.keys()) {
      if (!this.readClue(clueNumber))
        continue
      learned = true
      this.pinWhoeverIsSettled()
    }
    return learned
  }

  /** Puts the guest with the fewest chairs left where they belong. */
  giveAway(answer: readonly Person[]) {
    const byChoices = this.waiting().sort((a, b) => this.optionsOf(a).length - this.optionsOf(b).length)
    this.options.set(byChoices[0], [answer.indexOf(byChoices[0])])
    this.pinWhoeverIsSettled()
  }

  private waiting(): Person[] {
    return this.puzzle.guests.filter(guest => !this.pinned.has(guest))
  }

  private optionsOf(person: Person): number[] {
    return this.options.get(person)!
  }

  private freeChairs(): number[] {
    const taken = [...this.pinned].map(person => this.optionsOf(person)[0])
    return Array.from({ length: this.puzzle.seats }, (_, chair) => chair).filter(chair => !taken.includes(chair))
  }

  /** Reads one clue and crosses out every chair it rules out. True when it crossed out anything. */
  private readClue(clueNumber: number): boolean {
    let learned = false
    for (const person of peopleIn(this.puzzle.clues[clueNumber])) {
      if (this.pinned.has(person))
        continue
      const ruledOut = this.optionsOf(person).filter(chair => !this.couldWork(clueNumber, person, chair))
      if (ruledOut.length === 0)
        continue
      const reasons = this.reasonsFor(clueNumber, person)
      for (const chair of ruledOut)
        this.crossedOut.get(person)!.set(chair, reasons)
      this.options.set(person, this.optionsOf(person).filter(chair => !ruledOut.includes(chair)))
      learned = true
    }
    return learned
  }

  /** Whether a chair could work for one person in a clue, given where the other person might still be. */
  private couldWork(clueNumber: number, person: Person, chair: number): boolean {
    const clue = this.puzzle.clues[clueNumber]
    const other = peopleIn(clue).find(someone => someone !== person)
    if (other === undefined)
      return clueHolds(clue, { [person]: chair }, this.puzzle) === 'yes'
    return this.optionsOf(other).some((theirs) => {
      const seating: Seating = { [person]: chair, [other]: theirs }
      return theirs !== chair && clueHolds(clue, seating, this.puzzle) === 'yes'
    })
  }

  /** The clue itself, then whatever has already narrowed down the other person in it. */
  private reasonsFor(clueNumber: number, person: Person): number[] {
    const other = peopleIn(this.puzzle.clues[clueNumber]).find(someone => someone !== person)
    if (other === undefined || this.pinned.has(other))
      return [clueNumber]
    const free = this.freeChairs()
    const behind = [...this.crossedOut.get(other)!].filter(([chair]) => free.includes(chair)).flatMap(([, clues]) => clues)
    return [...new Set([clueNumber, ...behind])]
  }

  /** Pins everybody who has one chair left, or who is the only one left for a chair, until nobody else is. */
  private pinWhoeverIsSettled() {
    for (let step = this.findSettled(); step !== undefined; step = this.findSettled()) {
      this.pin(step)
      for (const [clueNumber, clue] of this.puzzle.clues.entries()) {
        if (peopleIn(clue).includes(step.person))
          this.readClue(clueNumber)
      }
    }
  }

  private findSettled(): Step | undefined {
    const waiting = this.waiting()
    const freeChairs = this.freeChairs()
    const lastChair = waiting.find(guest => this.optionsOf(guest).length === 1)
    if (lastChair !== undefined) {
      const clues = freeChairs.flatMap(chair => this.crossedOut.get(lastChair)!.get(chair) ?? [])
      return { person: lastChair, chair: this.optionsOf(lastChair)[0], because: 'one chair', clues: [...new Set(clues)], freeChairs }
    }
    for (const chair of freeChairs) {
      const takers = waiting.filter(guest => this.optionsOf(guest).includes(chair))
      if (takers.length !== 1)
        continue
      const clues = waiting.flatMap(guest => guest === takers[0] ? [] : this.crossedOut.get(guest)!.get(chair) ?? [])
      return { person: takers[0], chair, because: 'one guest', clues: [...new Set(clues)], freeChairs }
    }
    return undefined
  }

  private pin(step: Step) {
    this.steps.push(step)
    this.pinned.add(step.person)
    this.options.set(step.person, [step.chair])
    for (const guest of this.waiting())
      this.options.set(guest, this.optionsOf(guest).filter(chair => chair !== step.chair))
  }
}
