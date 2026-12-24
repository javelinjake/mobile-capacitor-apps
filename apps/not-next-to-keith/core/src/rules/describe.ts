import type { Feature, Person, Seating, Wedding } from '../types'
import type { Playing } from './playing'
import { FEATURE_NAMES, nameOf } from '../family/people'
import { FEATURE_IDS } from '../types'
import { clueHolds } from './clue-holds'
import { isNear } from './neighbours'
import { sittingNextTo, whoIsIn } from './table'

/** "Mo", "Mo and Nan", "Mo, Nan and Dev". */
export function listNames(people: readonly Person[]): string {
  const names = people.map(nameOf)
  if (names.length < 2)
    return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** What a chair is near, or nothing. */
export function featureBy(wedding: Pick<Wedding, 'features'>, chair: number): Feature | undefined {
  return FEATURE_IDS.find(feature => isNear(wedding, chair, feature))
}

/** A chair as a place, for a screen reader: "Chair 5, near the cake, Keith. Next to Mo and Nan." */
export function describeChair(wedding: Wedding, playing: Pick<Playing, 'seating' | 'pencil'>, chair: number): string {
  const feature = featureBy(wedding, chair)
  const sitting = whoIsIn(playing.seating, chair)
  const pencilled = playing.pencil[chair] ?? []
  const place = [`Chair ${chair + 1}`, ...(feature ? [`near ${FEATURE_NAMES[feature]}`] : []), sitting ? nameOf(sitting) : 'empty']
  const sentences = [`${place.join(', ')}.`]
  if (!sitting && pencilled.length > 0)
    sentences.push(`Pencilled in: ${listNames(pencilled)}.`)
  const beside = sittingNextTo(wedding, playing.seating, chair)
  if (beside.length > 0)
    sentences.push(`Next to ${listNames(beside)}.`)
  return sentences.join(' ')
}

/** What a move did, for a screen reader: who went where, and any clue it breaks. */
export function describeMove(wedding: Wedding, before: Seating, after: Seating, showBroken: boolean): string {
  const people = [...wedding.guests]
  const moved = people.filter(person => before[person] !== after[person])
  const where = moved.map(person => after[person] === undefined ? `${nameOf(person)} is standing.` : `${nameOf(person)} is in chair ${after[person]! + 1}.`)
  if (!showBroken)
    return where.join(' ')
  const newlyBroken = wedding.clues.filter(clue => clueHolds(clue, after, wedding) === 'no' && clueHolds(clue, before, wedding) !== 'no')
  return [...where, ...newlyBroken.map(clue => `That breaks: ${clue.words}.`)].join(' ')
}

const SMALL_NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

/** Small numbers in words, the way the family would say them. */
export function inWords(count: number): string {
  return SMALL_NUMBERS[count] ?? String(count)
}

/** "I moved Keith six times", for the share picture. */
export function keithMovesInWords(moves: number): string {
  if (moves === 0)
    return 'I never moved Keith'
  if (moves === 1)
    return 'I moved Keith once'
  if (moves === 2)
    return 'I moved Keith twice'
  return `I moved Keith ${inWords(moves)} times`
}

/** "4:12". Hours are left as minutes: nobody wants to see how long Sunday took. */
export function minutesAndSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

/** "12 weddings running", "1 wedding running". */
export function weddingsRunning(streak: number): string {
  return `${streak} ${streak === 1 ? 'wedding' : 'weddings'} running`
}
