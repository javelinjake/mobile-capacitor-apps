import type { Day } from '../days/types'
import type { Evening } from '../grid/evening'
import type { Lights, Score } from '../grid/score'
import type { Cause } from './cause'
import { createRng } from '@ld/utils/random/rng'
import { cupFinal } from '../days/cup-final'
import { countLights, lightsFor, scoreOf } from '../grid/score'
import { TOWNS } from '../grid/towns'
import { causeOf } from './cause'
import { CUP_FINAL_SENTENCES, SENTENCES } from './sentences'

export interface Report {
  title: string
  line: string
  score: Score
  lights: Lights
  /** How many of the three were won. */
  won: number
  /** Towns that never went dark. */
  townsLit: number
  cause: Cause
  sentence: string
}

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']

/** "four seconds". Above twelve it is a number, because nobody wants to read twenty-three. */
function secondsInWords(count: number): string {
  const number = NUMBERS[count]?.toLowerCase() ?? String(count)
  return `${number} ${count === 1 ? 'second' : 'seconds'}`
}

const startWithCapital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

function fillIn(sentence: string, day: Day, evening: Evening, cause: Cause): string {
  const firstDark = evening.diary.townsLost[0]
  const words: Record<string, string> = {
    early: secondsInWords(cause.secondsEarly ?? 0),
    moment: cause.surge?.name ?? 'it',
    part: day.words.partOfDay,
    town: TOWNS[firstDark ?? 0]!,
  }
  const filled = sentence.replace(/\{(\w+)\}/g, (_, word: string) => words[word] ?? '')
  // A sentence can open with a filled-in word, and so can the one after a full stop.
  return startWithCapital(filled).replace(/\. ([a-z])/g, (_, letter: string) => `. ${letter.toUpperCase()}`)
}

/** The sentences that can be said about this go, leaving out any that need a surge or a dark town there was not. */
export function sentencesFor(day: Day, evening: Evening, cause: Cause): string[] {
  const all = [...SENTENCES[cause.id], ...(day.id === cupFinal.id ? CUP_FINAL_SENTENCES[cause.id] ?? [] : [])]
  return all.filter((sentence) => {
    const needsSurge = sentence.includes('{moment}') || sentence.includes('{early}')
    const needsTown = sentence.includes('{town}')
    return (!needsSurge || cause.surge !== undefined) && (!needsTown || evening.diary.townsLost.length > 0)
  })
}

/** Why it went the way it did, in one sentence. The same go always gets the same one. */
export function sentenceFor(day: Day, evening: Evening, cause: Cause): string {
  const rng = createRng(`${day.id} ${evening.seed} ${cause.second}`)
  return fillIn(rng.pick(sentencesFor(day, evening, cause)), day, evening, cause)
}

/** This many blackouts or more and nobody is making jokes about tea. */
const A_BAD_NIGHT = 3

function verdict(blackouts: number, won: number): { title: string, line: string } {
  if (blackouts === 0 && won === 3)
    return { title: 'Nobody noticed', line: 'That’s the best thing anyone can say about you.' }
  if (blackouts === 0)
    return { title: 'The lights stayed on', line: 'A bit of a wobble, and every kettle boiled.' }
  if (blackouts < A_BAD_NIGHT)
    return { title: 'A few cold cups of tea', line: 'Most people got one. Some people wrote in.' }
  return { title: 'The country’s sat in the dark', line: 'On the bright side, they can see the stars.' }
}

/** Everything the report says about a day that has finished. */
export function reportOn(day: Day, evening: Evening): Report {
  const score = scoreOf(evening.grid.totals, day.seconds)
  const lights = lightsFor(score, day.targets)
  const won = countLights(lights)
  const cause = causeOf(day, evening.diary, score)
  return {
    ...verdict(score.blackouts, won),
    score,
    lights,
    won,
    townsLit: TOWNS.length - evening.diary.townsLost.length,
    cause,
    sentence: sentenceFor(day, evening, cause),
  }
}
