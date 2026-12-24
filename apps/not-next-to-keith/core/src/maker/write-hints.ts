import type { Clue, Hint, Person, PlaceKind, Seating, Wedding } from '../types'
import type { Step } from './grade'
import { FEATURE_NAMES, nameOf } from '../family/people'
import { clueHolds, peopleIn } from '../rules/clue-holds'

type Told = Pick<Wedding, 'seats' | 'couple' | 'features' | 'answer'> & { clues: readonly Clue[] }

/** Lighting up more than this stops being a hint. */
const MOST_CLUES = 4
const MOST_CHAIRS = 4
/** How many clues Nan says out loud. Any others are lit up. */
const SAID_ALOUD = 2

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four']

// Nan gives every hint, so when a clue is about her she says "I" and "me".
const subject = (person: Person) => person === 'nan' ? 'I' : nameOf(person)
const object = (person: Person) => person === 'nan' ? 'me' : nameOf(person)
const owner = (person: Person) => person === 'nan' ? 'my' : `${nameOf(person)}’s`

function placeFact(kind: PlaceKind, person: Person, place: string): string {
  if (kind === 'notAtFeature')
    return `${subject(person)} can’t be by ${place}`
  return person === 'nan' ? `I need to be by ${place}` : `${nameOf(person)} needs to be by ${place}`
}

/** A clue as Nan would sum it up. */
export function factFrom(clue: Clue): string {
  if ('feature' in clue)
    return placeFact(clue.kind, clue.a, FEATURE_NAMES[clue.feature])
  const { kind, a, b } = clue
  switch (kind) {
    case 'apart': return `${subject(a)} can’t be next to ${object(b)}`
    case 'together': return `${subject(a)} ${a === 'nan' ? 'have' : 'has'} to be next to ${object(b)}`
    case 'opposite': return `${subject(a)} ${a === 'nan' ? 'go' : 'goes'} straight across from ${object(b)}`
    case 'leftOf': return `${subject(a)} ${a === 'nan' ? 'go' : 'goes'} on ${owner(b)} left`
    case 'oneBetween': return `there’s one person between ${object(a)} and ${object(b)}`
  }
}

function startSentence(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function facts(told: Told, clues: readonly number[]): string {
  const said = clues.slice(0, SAID_ALOUD).map(number => factFrom(told.clues[number]))
  return startSentence(said.join(', and '))
}

/** Whether a chair could suit somebody by this clue alone, with everyone placed so far in their chairs. */
function couldSuit(told: Told, clue: Clue, person: Person, chair: number, placed: Seating, freeChairs: readonly number[]): boolean {
  const other = peopleIn(clue).find(someone => someone !== person)
  if (!peopleIn(clue).includes(person) || other === undefined)
    return clueHolds(clue, { ...placed, [person]: chair }, told) !== 'no'
  const theirChairs = placed[other] === undefined ? freeChairs.filter(free => free !== chair) : [placed[other]]
  return theirChairs.some(theirs => clueHolds(clue, { [person]: chair, [other]: theirs }, told) === 'yes')
}

/** The free chairs that suit somebody by every clue behind this step, each clue read on its own. */
function chairsThatSuit(told: Told, step: Step, placed: Seating): number[] {
  return step.freeChairs.filter(chair =>
    step.clues.every(number => couldSuit(told, told.clues[number], step.person, chair, placed, step.freeChairs)),
  )
}

/** One way to end a hint for each guest in turn, so Nan doesn't sound like a machine. */
function endingFor(person: Person, turn: number): string {
  const endings = [
    `So where does that leave ${object(person)}?`,
    `Try ${object(person)} in each one. Only one works.`,
    `Which of these is left for ${object(person)}?`,
  ]
  return endings[turn % endings.length]
}

/** How to follow one clue that leaves a single chair, without saying which. */
function howToFollow(clue: Clue, person: Person): string {
  if (clue.kind === 'atFeature' || clue.kind === 'notAtFeature')
    return 'Only one free chair will do.'
  if (clue.kind === 'leftOf' && person === clue.a)
    return 'We’re all facing the middle, so that’s the next chair clockwise.'
  if (clue.kind === 'leftOf')
    return 'We’re all facing the middle, so count one chair back, anticlockwise.'
  if (clue.kind === 'opposite') {
    const other = person === clue.a ? clue.b : clue.a
    return `Find ${object(other)}, then look right across the table.`
  }
  return 'Only one free chair fits that.'
}

/** Where everyone else in a clue is sitting, so there is somewhere to start looking. */
function whereTheOthersAre(clue: Clue, person: Person, placed: Seating): number[] {
  return peopleIn(clue).filter(other => other !== person).flatMap(other => placed[other] ?? [])
}

function writeHint(told: Told, step: Step, placed: Seating, turn: number): Hint {
  const { person } = step
  if (step.clues.length === 0)
    return { about: person, title: 'One chair left', says: `Everyone else is sorted, so there’s only one place left for ${object(person)}.`, clues: [], chairs: [step.chair] }

  const nearest = step.clues.slice(0, MOST_CLUES)
  const clues = [...nearest].sort((a, b) => a - b)
  if (step.because === 'one guest')
    return { about: person, title: 'Who gets this chair?', says: `${facts(told, nearest)}. So who’s left for this one?`, clues, chairs: [step.chair] }

  const chairs = chairsThatSuit(told, step, placed)
  if (chairs.length > MOST_CHAIRS)
    return { about: person, title: `Where can ${subject(person)} go?`, says: `${facts(told, nearest)}. ${endingFor(person, 0)}`, clues, chairs: [] }
  if (chairs.length > 1)
    return { about: person, title: `${NUMBERS[chairs.length]} chairs for ${object(person)}`, says: `${facts(told, nearest)}. ${endingFor(person, turn)}`, clues, chairs }

  const main = told.clues[nearest[0]]
  if (nearest.length > 1)
    return { about: person, title: `Where can ${subject(person)} go?`, says: `${facts(told, nearest)}. Only one free chair fits both.`, clues, chairs: whereTheOthersAre(main, person, placed) }
  return { about: person, title: `A place for ${object(person)}`, says: `${facts(told, nearest)}. ${howToFollow(main, person)}`, clues, chairs: whereTheOthersAre(main, person, placed) }
}

/**
 * Turns the grader's working into hints, in the order the guests fall into place. Each one lights up the clues that
 * matter and the chairs worth looking at, and leaves the last step to the player.
 */
export function writeHints(told: Told, steps: readonly Step[]): Hint[] {
  const placed: Seating = { [told.couple[0]]: 0, [told.couple[1]]: 1 }
  return steps.map((step, turn) => {
    const hint = writeHint(told, step, placed, turn)
    placed[step.person] = step.chair
    return hint
  })
}
