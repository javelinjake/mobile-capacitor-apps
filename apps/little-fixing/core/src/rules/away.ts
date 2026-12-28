import type { LetterKind } from './letter-kinds'
import type { Mistake, Part, Print, Save, Village } from './types'
import numbers from './away.json'
import { mondayOf } from './calendar'
import { find } from './items'
import { isForJob, isMadeNeatly, neatPay } from './jobs'
import { aboutWhat } from './letter-kinds'
import { dayOfTheLight } from './other-light'
import away from './parts/away.json'
import { bank } from './takings'

/**
 * Letters from away: from the first Monday after the light there is one a week, from somewhere else, with something broken
 * in it. You mend it and post it at Pat’s, and the Monday after that a postcard comes back. There are twenty-four things and
 * twenty-four places, and when they have all been round they go round again, for ever: each place has something else, somebody
 * else has the pen, and something else has gone wrong with it.
 *
 * It all goes by the number of the letter. Nothing is ever late, and nobody minds a wrong one: that brings a postcard as
 * well, and then it is in your notebook for another go.
 */

const { laps, mostOpen } = numbers

export const LETTERS_IN_A_LAP = laps.letters
/** The jobs, in the order they come. */
export const AWAY_JOBS: readonly string[] = away.map(({ id }) => id)
const JOBS = new Set(AWAY_JOBS)
/** How many there are with any that came with an update: one place for each, and one postcard to have from it. */
export const LETTERS_THERE_ARE = AWAY_JOBS.length
/**
 * Any past the first twenty-four came with an update, and are numbered from here, in a row of their own. So the number of a
 * letter somebody has had means what it always did, and a new one is really new to everybody.
 */
export const ADDED_SINCE = 1_000_000
export const isFromAway = (part: string): boolean => JOBS.has(part)

/** How something came out, as whoever gets it would see it. */
export type Arrived = 'neat' | 'fine' | 'wrong' | Mistake
const ARRIVED: readonly string[] = ['neat', 'fine', 'wrong', 'too-tight', 'too-loose', 'snapped', 'sticks-out', 'backwards']

/** Everything about one letter that is not words. All but the job are places in a list. */
export interface AwayLetter {
  number: number
  /** How many times all of them had come before it. */
  lap: number
  job: string
  place: number
  writer: number
  cause: number
  reply: number
}

/** The first letter is number one, and there is no last. */
export function awayLetter(number: number): AwayLetter {
  if (number > ADDED_SINCE) {
    const index = laps.letters + number - ADDED_SINCE - 1
    return { number, lap: 0, job: AWAY_JOBS[index]!, place: index, writer: 0, cause: 0, reply: 0 }
  }
  const [lap, position] = [Math.floor((number - 1) / laps.letters), (number - 1) % laps.letters]
  return {
    number,
    lap,
    job: AWAY_JOBS[position]!,
    // The places move along against the jobs, so nowhere sends the same thing again until every place has sent it.
    place: (position + lap * laps.movesOnBy) % laps.letters,
    writer: lap % laps.writers,
    // Not the first of everything in one round and the second in the next, because those were written together and sound it.
    cause: (position + lap) % laps.causes,
    reply: lap % laps.replies,
  }
}

export const AWAY = 'away'
const POSTCARD = 'postcard'

/** Of a letter that there is. One that came with a newer version of the game than this is not. */
const isNumber = (words: string | undefined) => words !== undefined && /^[1-9]\d*$/.test(words) && Number(words) <= ADDED_SINCE + LETTERS_THERE_ARE - laps.letters

/** A postcard’s own words for itself: which letter it answers, how the thing came out, and which go it was. */
export interface Postcard { letter: AwayLetter, arrived: Arrived, go: number }

/** Out of `12:neat:1`. Null for anything that is not one. */
export function readPostcard(about: string): Postcard | null {
  const [number, arrived, go, ...more] = about.split(':')
  if (!isNumber(number) || !isNumber(go) || !ARRIVED.includes(arrived ?? '') || more.length > 0)
    return null
  return { letter: awayLetter(Number(number)), arrived: arrived as Arrived, go: Number(go) }
}

type Letters = Pick<Save, 'letters'>

/** The numbers of the letters from away that have come. */
const numbersCome = ({ letters }: Letters) => letters.map(({ id }) => aboutWhat(id)).filter(({ kind }) => kind === AWAY).map(({ about }) => Number(about))

/** Every postcard you have read, the oldest first. */
export function postcardsRead({ letters }: Letters): Postcard[] {
  return letters.filter(({ isRead }) => isRead).map(({ id }) => aboutWhat(id)).flatMap(({ kind, about }) => kind === POSTCARD ? readPostcard(about) ?? [] : [])
}

/** Everybody who has had something back from you that works, for the book and anybody else who counts. */
export const mendedAway = (save: Letters): number => postcardsRead(save).filter(({ arrived }) => arrived !== 'wrong').length

/** The wall in your room: a place for each of them, with the last postcard from there on it, or nothing yet. */
export function postcardWall(save: Letters): (Postcard | null)[] {
  const read = postcardsRead(save)
  return Array.from({ length: LETTERS_THERE_ARE }, (_, place) => read.findLast(({ letter }) => letter.place === place) ?? null)
}

/** How many of the places have one up. */
export const postcardsUp = (save: Letters): number => postcardWall(save).filter(one => one !== null).length

/** The letter that a job in the notebook goes with: the last that sent it. */
export function letterFor(save: Letters, job: string): AwayLetter | null {
  const number = numbersCome(save).findLast(one => awayLetter(one).job === job)
  return number === undefined ? null : awayLetter(number)
}

/** Still to be mended: the letter is on the mat, what was in it is in the notebook, or it is on its way back to you for another go. */
function openNow(save: Save) {
  return save.letters.filter(({ id, isRead }) => aboutWhat(id).kind === AWAY && !isRead).length
    + save.asked.filter(isFromAway).length
    + save.posted.filter(({ card }) => readPostcard(card)?.arrived === 'wrong').length
}

/** The first time round, then any that have been added since, once each, and then round again for ever. */
function nextNumber(save: Letters): number {
  const come = numbersCome(save)
  const round = come.filter(number => number <= ADDED_SINCE).length
  const added = AWAY_JOBS.slice(laps.letters).map((_, index) => ADDED_SINCE + index + 1).find(number => !come.includes(number))
  return round >= laps.letters && added ? added : round + 1
}

/**
 * One a week, on the Monday, or on the next morning with room for it. Two waiting to be mended is plenty for anybody, so
 * there is not another until one of those has gone.
 */
export const fromAway: LetterKind = {
  kind: AWAY,
  due: (_village, save) => {
    const [light, monday] = [dayOfTheLight(save), mondayOf(save.day)]
    const hasCome = save.letters.some(({ id, day }) => aboutWhat(id).kind === AWAY && day >= monday)
    const next = awayLetter(nextNumber(save))
    const isOut = save.asked.includes(next.job) || save.posted.some(({ card }) => readPostcard(card)?.letter.job === next.job)
    return light === null || monday <= light || hasCome || isOut || openNow(save) >= mostOpen ? [] : [String(next.number)]
  },
  isKnown: isNumber,
}

/** The Monday after you posted it. */
export const postcards: LetterKind = {
  kind: POSTCARD,
  due: (_village, save) => save.posted.filter(({ day }) => day < mondayOf(save.day)).map(({ card }) => card),
  isKnown: about => readPostcard(about) !== null,
}

/** The mat has been read: what was in the envelope goes in the notebook, and a postcard about a wrong one puts it back there. */
export function openedFromAway(save: Save, id: string): Save {
  const { kind, about } = aboutWhat(id)
  if (kind === AWAY) {
    const { job } = awayLetter(Number(about))
    return save.asked.includes(job) ? save : { ...save, asked: [...save.asked, job] }
  }
  const postcard = kind === POSTCARD ? readPostcard(about) : null
  if (!postcard)
    return save
  const { letter: { job }, arrived } = postcard
  const after = { ...save, posted: save.posted.filter(({ card }) => card !== about) }
  // You wrote the sizes down the first time.
  return arrived !== 'wrong' || after.asked.includes(job) ? after : { ...after, asked: [...after.asked, job], measured: [...after.measured, job] }
}

/** On the mat with its envelope, and nobody has had the callipers near it yet. */
export const toMeasureFromAway = (save: Save): string | null => save.asked.find(id => isFromAway(id) && !save.measured.includes(id)) ?? null

/** In your hands, and ready to go to Pat’s: one for each letter. Of two the same it is the last you picked up, because nobody makes another of one that was right. */
export function toPostAway({ carrying, asked }: Pick<Save, 'carrying' | 'asked'>): Print[] {
  const ready = carrying.filter(({ part, for: whoFor }) => !whoFor && isFromAway(part) && asked.includes(part))
  return ready.filter(({ part }, index) => ready.findLastIndex(other => other.part === part) === index)
}

function howItArrives(part: Part, print: Print): Arrived {
  if (print.plastic !== part.plastic)
    return 'wrong'
  return print.mistake ?? (isMadeNeatly(part, print) ? 'neat' : 'fine')
}

const without = (id: string) => (other: string) => other !== id

/**
 * Over Pat’s counter, everything for somewhere else that you are holding. It pays there and then, whatever it is made of,
 * and a quarter more for one that could not have been better. Doing it again pays nothing, the same as at home.
 */
export function postAway(village: Village, save: Save): Save {
  return toPostAway(save).reduce((before, print) => postOne(before, find(village, print.part), print), save)
}

function postOne(save: Save, part: Part, print: Print): Save {
  const letter = letterFor(save, part.id)
  if (!letter)
    return save
  const before = save.letters.map(({ id }) => aboutWhat(id)).filter(({ kind, about }) => kind === POSTCARD && readPostcard(about)?.letter.number === letter.number).length
  const [arrived, go] = [howItArrives(part, print), before + 1]
  const isNeat = arrived === 'neat'
  const { [part.id]: _done, ...settled } = save.settled
  const isSame = isForJob(part.id)
  const after: Save = {
    ...save,
    // All of it goes, with any spare, so that the next one like it starts from an envelope.
    carrying: save.carrying.filter(one => !isSame(one)),
    shelf: save.shelf.filter(one => !isSame(one)),
    asked: save.asked.filter(without(part.id)),
    measured: save.measured.filter(without(part.id)),
    settled,
    skills: isNeat ? { ...save.skills, ...Object.fromEntries((print.skills ?? []).map(skill => [skill, (save.skills[skill] ?? 0) + 1])) } : save.skills,
    posted: [...save.posted, { card: `${letter.number}:${arrived}:${go}`, day: save.day }],
  }
  const money = go > 1 ? 0 : isNeat ? neatPay(part.pays) : part.pays
  return bank(after, { what: 'posted', count: 1, money })
}
