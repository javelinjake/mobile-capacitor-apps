import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import { bear as numbers } from './numbers.json'

/**
 * Name the bear. It has a name already, in an envelope, and nine to choose from. Mrs Lall has told three people one thing
 * each about it, in confidence, and put together there is only one name it can be.
 */

/** What there is to know about a name, and whoever is told that sort of thing. */
export type ClueKind = 'food' | 'person' | 'long' | 'e' | 'double' | 'early'
export interface Clue {
  kind: ClueKind
  /** It is, or it is not. */
  isSo: boolean
}

interface Name {
  name: string
  is?: string
}

const called: readonly Name[] = numbers.called

const IS_SO: Record<ClueKind, (name: Name) => boolean> = {
  food: ({ is }) => is === 'food',
  person: ({ is }) => is === 'person',
  long: ({ name }) => name.length >= numbers.long,
  e: ({ name }) => name.toLowerCase().includes('e'),
  double: ({ name }) => /(.)\1/.test(name.toLowerCase()),
  early: ({ name }) => name[0]! <= 'M',
}
const KINDS = Object.keys(IS_SO) as ClueKind[]

export interface Bear {
  /** Nine, in the order of the alphabet. */
  names: string[]
  /** The one in the envelope. */
  right: string
  clues: Clue[]
  /** Whoever else picked each of them. Whatever you pick, somebody has. */
  alsoPicked: Record<string, Who>
}

/** Every name that is left once you know this much. */
export function namesLeft(names: readonly string[], clues: readonly Clue[]): string[] {
  return names.filter(name => clues.every(({ kind, isSo }) => IS_SO[kind](called.find(one => one.name === name)!) === isSo))
}

/** Three that leave only the one, and none of them on its own does. */
function cluesFor(names: readonly string[], right: string, kinds: readonly ClueKind[]): Clue[] | null {
  const about = (kind: ClueKind): Clue => ({ kind, isSo: namesLeft([right], [{ kind, isSo: true }]).length === 1 })
  const pairs = kinds.flatMap((first, one) => kinds.slice(one + 1).flatMap((second, two) => kinds.slice(one + two + 2).map(third => [first, second, third])))
  const threes = pairs.map(three => three.map(about))
  return threes.find(clues => namesLeft(names, clues).length === 1 && clues.every(clue => namesLeft(names, clues.filter(one => one !== clue)).length > 1)) ?? null
}

/** This year’s. The bear is the same bear, and nobody mentions it. The name is the next one down the list, so it is never last year’s. */
export function bearFor(save: Pick<Save, 'seed' | 'day'>): Bear {
  const everyName = bigDayDice({ seed: save.seed, day: 1 }, 'fete', 'names').shuffle(called.map(({ name }) => name))
  const right = everyName[yearOf(save.day) % everyName.length]!
  const others = everyName.filter(name => name !== right)
  const dice = bigDayDice(save, 'fete', 'bear')
  // Nearly every nine will do. The dice are thrown again for the odd one that would not.
  for (;;) {
    const names = [right, ...dice.shuffle(others).slice(0, numbers.names - 1)].sort()
    const clues = cluesFor(names, right, dice.shuffle(KINDS))
    const also = dice.shuffle(numbers.pickers as Who[])
    if (clues)
      return { names, right, clues, alsoPicked: Object.fromEntries(names.map((name, index) => [name, also[index % also.length]!])) }
  }
}
