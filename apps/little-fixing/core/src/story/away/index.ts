import type { AwayLetter, Postcard } from '../../rules/away'
import type { Part } from '../../rules/types'
import type { LetterWords, Stranger } from '../chapters/types'
import type { Looks } from '../mistakes/types'
import type { PartWords } from '../types'
import type { AwayJob, Later } from './types'
import { awayLetter, readPostcard } from '../../rules/away'
import written from '../../rules/parts/away.json'
import { tell } from '../say'
import { firstTwelve } from './jobs-one'
import { secondTwelve } from './jobs-two'
import { later } from './later'
import { places } from './places'

export { later as sinceThen } from './later'
export { places as awayPlaces } from './places'
export type { AwayJob, Place } from './types'

/**
 * Every word that comes from away. A letter is put together from the place that writes it, which never says what is broken,
 * and the thing that broke, which never says where it was, so that any of them can go with any other. The clue about the
 * plastic and the one about the fit are the part’s own, and are in the letter just as they are in your notebook.
 */

export const awayJobs: Record<string, AwayJob> = { ...firstTwelve, ...secondTwelve }
const parts = new Map((written as unknown as Part[]).map(part => [part.id, part]))

/** "the bakery, Upper Dribble" */
export const placeCalled = ({ place }: AwayLetter): string => places[place]!.name

/** Who has the pen, and where. */
export function writerOf({ place, writer }: AwayLetter): Stranger {
  const { id, name, writers } = places[place]!
  return { name: writers[writer]!, place: name, picture: id }
}

/** How this place says hello, goodbye and thank you this time. Only the first letter from anywhere is from strangers. */
function mannersOf({ place, lap }: AwayLetter): Later {
  const first = places[place]!
  const since = later[first.id]!
  const { bye, extra } = lap % 2 === 0 ? first : since
  return { hello: lap === 0 ? first.hello : since.hello, bye, extra }
}

/** What is on the mat. */
export function awayWords(about: string): LetterWords {
  const letter = awayLetter(Number(about))
  const { hello, bye } = mannersOf(letter)
  const { name, clue, fitClue } = parts.get(letter.job)!
  return {
    from: writerOf(letter),
    about: name,
    says: [hello, awayJobs[letter.job]!.causes[letter.cause]!, `${clue}.`, ...fitClue ? [fitClue] : [], bye],
  }
}

/** On a postcard about one that has to be done again. Nobody minds, and it does not say why. */
export const ANOTHER_GO = 'Could we have another go? It’s back in your notebook. We’re not in any hurry, and we like the post.'

/** What a postcard says came of it. */
export function whatHappened({ letter, arrived }: Postcard): string {
  const { works, wrong, mistakes } = awayJobs[letter.job]!
  if (arrived === 'wrong')
    return wrong
  return (arrived === 'neat' || arrived === 'fine' ? undefined : mistakes[arrived]) ?? works[letter.reply]!
}

export function postcardWords(about: string): LetterWords | undefined {
  const postcard = readPostcard(about)
  if (!postcard)
    return undefined
  const { letter, arrived } = postcard
  const more = arrived === 'wrong' ? [ANOTHER_GO] : arrived === 'neat' ? [mannersOf(letter).extra] : []
  return { from: writerOf(letter), isPostcard: true, about: `A postcard about ${awayJobs[letter.job]!.carry}`, says: [whatHappened(postcard), ...more] }
}

/** Where all of them are, until they go in the post. */
const ON_THE_MAT = 'on the mat'

/** The same words, the way every other job has them. None of these is ever fitted by you, so there is only the postcard to say how it went. */
export const awayParts: Record<string, PartWords> = Object.fromEntries(Object.entries(awayJobs).map(([id, { thing, carry, sent, causes, measured, works, wrong }]) => [id, {
  thing,
  carry,
  where: ON_THE_MAT,
  broken: sent,
  asks: [tell(causes[0])],
  waiting: sent,
  measured,
  fitted: [],
  mended: works[0],
  cracked: wrong,
}]))

export const awayLooks: Record<string, Looks> = Object.fromEntries(Object.entries(awayJobs).map(([id, { wrong, mistakes }]) => [id, { droops: wrong, ...mistakes }]))
