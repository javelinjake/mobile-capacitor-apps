import type { Fitted, Save } from './types'
import { dayName, isFriday } from './calendar'
import data from './other-light.json'

/**
 * The Other Light: somebody across the water, from January to April. When each part of it comes round, what the light has
 * said and what you said back, and when the boat comes in. It only ever looks at the save, so nothing is missed by being
 * late: it waits, and carries on from wherever you left it.
 */

export type MessageId = 'hello' | 'who-is-that' | 'ours-broke' | 'coming-over'

export interface Message {
  id: MessageId
  words: string
  /** The month of the chapter it comes in, from 1. */
  stage: number
  /** The letters of it that a wave got in front of. */
  gaps?: Gap[]
}

/**
 * A letter you only saw the start of: how many of its flashes were caught, and three letters that start like that. The wheel
 * is no help with it. You read all the others first, and then it is the only one of the three that makes sense there.
 */
export interface Gap {
  letter: string
  caught: number
  offers: string[]
}

const { from, morningsAfter, stages, daysAStage, messages: written } = data as { from: number, morningsAfter: number, stages: number, daysAStage: number, messages: Message[] }

export const messages = written
/** The last thing you make in it, for somebody you have not met. */
export const FOR_THE_SKERRY = 'skerry-handle'
/** The boat has come in. Written down, because it waits for you. */
export const BOAT_IN = 'the-boat-is-in'
/** The scene Merrin is met in. */
export const MEETING_MERRIN = 'merrin-comes-over'
export const THE_LIGHT = 'lens-gear'
const PIECES_OF_IT = 8

type Remembered = Pick<Save, 'day' | 'fitted' | 'seen' | 'flashes'>

const isIn = ({ fitted }: Pick<Save, 'fitted'>, part: string) => fitted[part] !== undefined
/** At least a night ago. */
const wasIn = (save: Remembered, part: string) => isIn(save, part) && save.fitted[part]!.day < save.day

/** The day the light came back, once that is over. Everything there is after the ending is counted from it. */
export function dayOfTheLight({ fitted, seen }: Pick<Save, 'fitted' | 'seen'>): number | null {
  const light: Fitted | undefined = fitted[THE_LIGHT]
  return light && light.pieces >= PIECES_OF_IT && seen.includes('the-light') ? light.day : null
}

/** From the morning after. */
export function isAfterTheLight(save: Pick<Save, 'day' | 'fitted' | 'seen'>): boolean {
  const day = dayOfTheLight(save)
  return day !== null && save.day > day
}

/** The morning it can begin: January, or a few mornings after the light came back. Nothing until that is over. */
export function otherLightFrom(save: Pick<Save, 'fitted' | 'seen'>): number | null {
  const day = dayOfTheLight(save)
  return day === null ? null : Math.max(from, day + morningsAfter)
}

/** How many of its months have come round: 0 before it has begun, and 4 from the last of them on. */
export function monthsIn(save: Remembered): number {
  const first = otherLightFrom(save)
  return first === null || save.day < first ? 0 : Math.min(stages, 1 + Math.floor((save.day - first) / daysAStage))
}

export const isOtherLightOn = (save: Remembered) => monthsIn(save) > 0
export const hasAnswered = ({ flashes }: Pick<Save, 'flashes'>, id: MessageId) => flashes.said[id] !== undefined
export const hasMetMerrin = ({ seen }: Pick<Save, 'seen'>) => seen.includes(MEETING_MERRIN)

const TURNS: Record<string, (save: Remembered) => boolean> = {
  'shutter-slats': save => isOtherLightOn(save) && save.seen.includes('another-light'),
  'shutter-handle': save => isIn(save, 'shutter-slats'),
  'code-wheel': save => monthsIn(save) >= 2 && save.seen.includes('answering'),
  'chart-clips': save => monthsIn(save) >= 2 && save.seen.includes('answering'),
  'pump-flap': save => hasAnswered(save, 'ours-broke'),
  'fog-horn-reed': save => hasAnswered(save, 'ours-broke'),
  'mooring-ring': save => hasAnswered(save, 'coming-over'),
  [FOR_THE_SKERRY]: save => wasIn(save, 'mooring-ring'),
}

/** Whether one of its eight jobs has come round. Everything that is not one of them has nothing here to wait for. */
export function hasComeUp(save: Remembered, part: string): boolean {
  return isIn(save, part) || (TURNS[part]?.(save) ?? true)
}

/** What each message waits for, besides its month and the one before it. */
const WAITS_FOR: Partial<Record<MessageId, string[]>> = {
  'hello': ['code-wheel'],
  'coming-over': ['pump-flap', 'fog-horn-reed'],
}

/** The one the light is flashing that you have not answered. Each comes the night after the one before it. */
export function messageWaiting(save: Remembered): Message | null {
  const next = messages.findIndex(({ id }) => !hasAnswered(save, id))
  const message = messages[next]
  const before = save.flashes.said[messages[next - 1]?.id ?? 'hello']
  if (!message || monthsIn(save) < message.stage || !(WAITS_FOR[message.id] ?? []).every(part => isIn(save, part)))
    return null
  return next === 0 || (before !== undefined && before.day < save.day) ? message : null
}

/** What it is flashing at the moment. HELLO, over and over, from the first night. Nothing before that. */
export function flashing(save: Remembered): string | null {
  if (!isOtherLightOn(save))
    return null
  if (hasMetMerrin(save))
    return 'GOOD NIGHT'
  const last = messages.findLast(({ id }) => hasAnswered(save, id))
  return (messageWaiting(save) ?? last ?? messages[0]!).words
}

/** You know what this letter looks like now, wherever it comes up. */
export function learnLetter(save: Save, letter: string): Save {
  return save.flashes.letters.includes(letter) ? save : { ...save, flashes: { ...save.flashes, letters: save.flashes.letters + letter } }
}

/** What there is to see of a message: a question mark, which flashes nothing, for each letter that a wave got in front of, until you know it. */
export const throughTheSpray = ({ words, gaps = [] }: Message, known: string): string => [...words].map(letter => !known.includes(letter) && gaps.some(gap => gap.letter === letter) ? '?' : letter).join('')

export const lettersOf = (words: string) => [...new Set(words.replaceAll(' ', ''))]
export const canRead = ({ flashes }: Pick<Save, 'flashes'>, words: string) => lettersOf(words).every(letter => flashes.letters.includes(letter))

/** You say something back. Only to what it is saying now, and only once you have read it. */
export function answerLight(save: Save, id: MessageId, answer: string): Save {
  const message = messageWaiting(save)
  if (message?.id !== id || !canRead(save, message.words))
    return save
  return { ...save, flashes: { ...save.flashes, said: { ...save.flashes.said, [id]: { day: save.day, answer } } } }
}

const isMade = ({ shelf, carrying }: Pick<Save, 'shelf' | 'carrying'>) => [...shelf, ...carrying].some(({ part }) => part === FOR_THE_SKERRY)

/** You have made it, and there is nobody to give it to until the boat comes. */
export const isWaitingForTheBoat = (save: Save) => save.asked.includes(FOR_THE_SKERRY) && isMade(save) && !save.seen.includes(BOAT_IN)

/** The first Saturday morning there is something to come for. It stays until you have been. */
export function boatComesIn(morning: Save): Save {
  return isWaitingForTheBoat(morning) && dayName(morning.day) === 'Saturday' ? { ...morning, seen: [...morning.seen, BOAT_IN] } : morning
}

/** Tied up at the jetty: from that Saturday until you have met, for the rest of that day, and every Friday since. */
export function isMerrinHere(save: Remembered): boolean {
  if (!hasMetMerrin(save))
    return save.seen.includes(BOAT_IN)
  return isFriday(save.day) || save.fitted[FOR_THE_SKERRY]?.day === save.day
}

/**
 * It has gone home with Merrin. Whatever it is made of, it is on a gate across the water, so nothing more is ever heard
 * about it, and any spare of it is yours to keep in a drawer.
 */
export function goesToTheSkerry(save: Save): Save {
  const isSpare = ({ part }: { part: string }) => part === FOR_THE_SKERRY
  return {
    ...save,
    asked: save.asked.filter(id => id !== FOR_THE_SKERRY),
    cracks: save.cracks.filter(crack => !isSpare(crack)),
    shelf: save.shelf.filter(print => !isSpare(print)),
    carrying: save.carrying.filter(print => !isSpare(print)),
  }
}
