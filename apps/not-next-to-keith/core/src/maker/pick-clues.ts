import type { Rng } from '@ld/utils/random/rng'
import type { Clue, Person, Seating, Wedding } from '../types'
import type { Puzzle } from './solve'
import { GAME } from '../config'
import { areSweethearts, feudBetween } from '../family/feuds'
import { relative } from '../family/people'
import { clueHolds, peopleIn } from '../rules/clue-holds'
import { FEATURE_IDS, PAIR_KINDS } from '../types'
import { hasOneAnswer } from './solve'

type Room = Pick<Wedding, 'seats' | 'couple' | 'guests' | 'features' | 'answer'>

/** The most clues of one kind in a wedding, so no list reads like a stuck record. */
const MOST_OF_A_KIND = 3

/** Clues the family is known for turn up this much more often than the rest. */
const FAMILY_FAVOURITE = 8

/** Clues that say little ('not next to', 'not near') come up less often than ones that pin somebody down. */
const VAGUE = 1
const USEFUL = 2

function weightOf(clue: Clue): number {
  if ('feature' in clue) {
    const isTheirSpot = relative(clue.a).likes === clue.feature
    if (isTheirSpot)
      return FAMILY_FAVOURITE
    return clue.kind === 'atFeature' ? USEFUL : VAGUE
  }
  if (feudBetween(clue.a, clue.b))
    return FAMILY_FAVOURITE
  if (clue.kind === 'together' && areSweethearts(clue.a, clue.b))
    return FAMILY_FAVOURITE
  return clue.kind === 'apart' ? VAGUE : USEFUL
}

/** Clues nobody in this family would say, however true they are. */
function isOutOfCharacter(clue: Clue): boolean {
  if ('feature' in clue)
    return clue.a === 'nan' && clue.kind === 'notAtFeature' && clue.feature === 'cake'
  if (feudBetween(clue.a, clue.b))
    return clue.kind === 'together' || clue.kind === 'leftOf'
  if (areSweethearts(clue.a, clue.b))
    return clue.kind === 'apart' || clue.kind === 'oneBetween'
  return false
}

/** Every clue that is true of the finished table and that somebody might actually say. */
export function trueClues(room: Room): Clue[] {
  const seating: Seating = Object.fromEntries(room.answer.map((person, chair) => [person, chair]))
  const people = [...room.guests, ...room.couple]
  const clues: Clue[] = []

  for (const a of room.guests) {
    for (const feature of FEATURE_IDS) {
      if (room.features[feature])
        clues.push({ kind: 'atFeature', a, feature }, { kind: 'notAtFeature', a, feature })
    }
  }
  for (const [place, a] of people.entries()) {
    for (const b of people.slice(place + 1)) {
      if (room.couple.includes(a) && room.couple.includes(b))
        continue
      for (const kind of PAIR_KINDS)
        clues.push({ kind, a, b })
      clues.push({ kind: 'leftOf', a: b, b: a })
    }
  }
  return clues.filter(clue => clueHolds(clue, seating, room) === 'yes' && !isOutOfCharacter(clue))
}

/** Puts clues in a random order that leans towards the heavier ones. */
function inRandomOrder(clues: readonly Clue[], rng: Rng): Clue[] {
  return clues
    .map(clue => ({ clue, draw: rng.next() ** (1 / weightOf(clue)) }))
    .sort((one, other) => other.draw - one.draw)
    .map(entry => entry.clue)
}

function areAboutTheSamePair(one: Clue, other: Clue): boolean {
  const people = peopleIn(one)
  return people.length === 2 && peopleIn(other).length === 2 && peopleIn(other).every((person: Person) => people.includes(person))
}

function wouldRepeat(clue: Clue, chosen: readonly Clue[]): boolean {
  if (chosen.filter(other => other.kind === clue.kind).length >= MOST_OF_A_KIND)
    return true
  if ('feature' in clue)
    return chosen.some(other => 'feature' in other && other.a === clue.a)
  return chosen.some(other => areAboutTheSamePair(clue, other))
}

/**
 * Picks the clues for a finished table: adds them one at a time until there is only one answer, then takes back every
 * one that turned out not to be needed. Nothing when they never add up to one answer.
 */
export function pickClues(room: Room, rng: Rng): Clue[] | undefined {
  const withClues = (clues: readonly Clue[]): Puzzle => ({ ...room, clues })
  let chosen: Clue[] = []
  for (const clue of inRandomOrder(trueClues(room), rng)) {
    if (wouldRepeat(clue, chosen))
      continue
    chosen.push(clue)
    if (hasOneAnswer(withClues(chosen)))
      break
  }
  if (!hasOneAnswer(withClues(chosen)))
    return undefined

  for (const clue of [...chosen].reverse()) {
    const without = chosen.filter(other => other !== clue)
    if (hasOneAnswer(withClues(without)))
      chosen = without
  }
  return isGoodMix(chosen) ? chosen : undefined
}

/** Few enough to read, varied enough to be interesting, and Keith comes into it. */
function isGoodMix(clues: readonly Clue[]): boolean {
  const kinds = new Set(clues.map(clue => clue.kind))
  const mentionsKeith = clues.some(clue => peopleIn(clue).includes('keith'))
  return clues.length <= GAME.mostClues && kinds.size >= GAME.fewestKinds && mentionsKeith
}
