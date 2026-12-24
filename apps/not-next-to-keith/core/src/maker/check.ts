import type { Wedding } from '../types'
import { addDays } from '@ld/utils/date/local-time'
import { GAME } from '../config'
import { clueStates, openingSeating } from '../rules/table'
import { grade } from './grade'
import { solve } from './solve'

function sameOrder(one: readonly string[], other: readonly string[]): boolean {
  return one.length === other.length && one.every((person, chair) => person === other[chair])
}

/** Everything wrong with one wedding, in plain words. Empty when it is fit to ship. */
export function problemsWith(wedding: Wedding): string[] {
  const problems: string[] = []
  const say = (problem: string) => problems.push(`${wedding.id}: ${problem}`)

  const answers = solve(wedding)
  if (answers.length === 0)
    say('has no answer')
  else if (answers.length > 1)
    say('has more than one answer')
  else if (!sameOrder(answers[0], wedding.answer))
    say('has an answer that is not the one in the file')

  const { tries, rounds } = grade(wedding, wedding.answer)
  if (tries > 0)
    say('needs a guess')
  if (rounds !== wedding.rounds)
    say(`says it takes ${wedding.rounds} rounds, but it takes ${rounds}`)

  if (wedding.guests.length !== wedding.seats - 2 || new Set(wedding.answer).size !== wedding.seats)
    say('does not have one person for each chair')
  if (!wedding.guests.includes('keith'))
    say('has no Keith')
  if (wedding.clues.length > GAME.mostClues)
    say(`has ${wedding.clues.length} clues`)
  if (new Set(wedding.clues.map(clue => clue.kind)).size < GAME.fewestKinds)
    say('has too few kinds of clue')
  for (const clue of wedding.clues) {
    if (clue.words.length > GAME.clueLength)
      say(`has a clue that is too long: ${clue.words}`)
    if (/[{}]/.test(clue.words))
      say(`has a clue with a name missing: ${clue.words}`)
  }
  problems.push(...problemsWithHints(wedding))
  if (clueStates(wedding, openingSeating(wedding)).includes('no'))
    say('opens with a clue already broken')
  return problems
}

/** Every guest you have to seat needs a hint, and a hint may only point at things that are there. */
function problemsWithHints(wedding: Wedding): string[] {
  const problems: string[] = []
  const toSeat = wedding.guests.filter(guest => !wedding.seated?.includes(guest))
  for (const guest of toSeat) {
    if (!wedding.hints.some(hint => hint.about === guest))
      problems.push(`${wedding.id}: has no hint about ${guest}`)
  }
  for (const hint of wedding.hints) {
    if (hint.clues.some(clue => !wedding.clues[clue]) || hint.chairs.some(chair => chair < 0 || chair >= wedding.seats))
      problems.push(`${wedding.id}: has a hint that points at nothing`)
  }
  return problems
}

/** Dates used twice or skipped, between the first daily and the last. */
export function problemsWithDates(dailies: readonly Wedding[]): string[] {
  const problems: string[] = []
  for (const [place, wedding] of dailies.entries()) {
    const before = dailies[place - 1]
    if (before && wedding.id !== addDays(before.id, 1))
      problems.push(`${wedding.id}: comes straight after ${before.id}, so a date is skipped or used twice`)
  }
  return problems
}

/** Ids used twice across every file. */
export function problemsWithIds(weddings: readonly Wedding[]): string[] {
  const seen = new Set<string>()
  const problems: string[] = []
  for (const { id } of weddings) {
    if (seen.has(id))
      problems.push(`${id}: is used twice`)
    seen.add(id)
  }
  return problems
}
