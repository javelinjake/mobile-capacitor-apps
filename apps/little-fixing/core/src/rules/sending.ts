import type { LetterKind } from './letter-kinds'
import type { PlasticId, Save, Village } from './types'
import { AWAY, awayLetter, postcardsRead } from './away'
import { createDice } from './dice'
import { aboutWhat } from './letter-kinds'
import numbers from './sending.json'
import { bank } from './takings'

/**
 * A printer for somebody else. Once a postcard has come home, the ferry hut writes to ask how you do it, and Pat puts a map
 * up. Somebody who never mends anything for anywhere else hears from them too, a few weeks after the first letter. From then
 * on you can pay for a printer to go to anywhere that has written to you, with a spool or two of whatever you think they will
 * want. They write and say what they made first, then again, and some of them send you something they made.
 *
 * Nowhere is ever finished with. After two, a place hands the next one on to somebody it knows, and that goes on for ever.
 * Nothing is late and nothing is lost: the wrong plastic only makes for a different first thing.
 */

/** One printer that has gone. Which go it is, is how many went to the same place before it. */
export interface Sent {
  /** The place, by the name its postcards go by. */
  place: string
  day: number
  spools: PlasticId[]
}

interface Far { id: string, at: readonly [x: number, y: number], costs: number, wants: PlasticId, gift?: string }

/** Everywhere there is, in the order they first write. The map is in dots, 120 across and 72 down. */
export const farPlaces: readonly Far[] = Object.entries(numbers.places as unknown as Record<string, Omit<Far, 'id'>>).map(([id, far]) => ({ id, ...far }))
export const MOST_SPOOLS = numbers.mostSpools
/** How many printers a place keeps for itself. Any after that are handed on. */
export const KEEPS = numbers.keeps

export const farPlace = (id: string): Far | undefined => farPlaces.find(place => place.id === id)

type Letters = Pick<Save, 'letters'>
type SoFar = Pick<Save, 'letters' | 'sent'>

const IDEA = 'idea'
const PRINT = 'print'
/** There is only the one. */
const HOW_DO_YOU = 'printers'

const hasRead = ({ letters }: Letters, kind: string, about: string) => letters.some(letter => letter.isRead && letter.id === `${kind}:${about}`)

/** Whether Pat’s map is on the wall: from when you have read the letter that asks. */
export const isFarMapUp = (save: Letters): boolean => hasRead(save, IDEA, HOW_DO_YOU)

/**
 * Two mornings after you first read a postcard, or as soon after that as there is room on the mat. With no postcard it is three
 * weeks after the first letter from away that you have read, so that nobody has to mend a thing to hear about the map.
 */
export const theIdea: LetterKind = {
  kind: IDEA,
  due: (_village, save) => {
    const first = (kind: string) => save.letters.find(({ id, isRead }) => isRead && aboutWhat(id).kind === kind)?.day ?? Infinity
    const from = Math.min(postcardsRead(save).length > 0 ? first('postcard') + numbers.ideaAfter : Infinity, first(AWAY) + numbers.ideaAnyway)
    return save.day >= from ? [HOW_DO_YOU] : []
  },
  isKnown: about => about === HOW_DO_YOU,
}

/** What a letter about a printer is: the first thing they made in what they wanted, or in something else, how it is going, and how it went on. */
export type News = 'hoped' | 'other' | 'next' | 'later'
const NEWS: readonly string[] = ['hoped', 'other', 'next', 'later']
export interface PrintLetter { place: string, go: number, news: News }

/** Out of `bakery:1:hoped`. Null for anything that is not one. */
export function readPrintLetter(about: string): PrintLetter | null {
  const [place = '', go = '', news = '', ...more] = about.split(':')
  return farPlace(place) && /^[1-9]\d*$/.test(go) && NEWS.includes(news) && more.length === 0 ? { place, go: Number(go), news: news as News } : null
}

/** Everything sent to one place, the first of them first. */
export const sentTo = ({ sent }: Pick<Save, 'sent'>, place: string): Sent[] => sent.filter(one => one.place === place)

/** How the first thing came out: as they had hoped, or as something else altogether. */
export const firstNews = ({ place, spools }: Sent): News => spools.includes(farPlace(place)!.wants) ? 'hoped' : 'other'

/** The day each letter about it is due. Only the first printer to go somewhere has more than one. */
function newsOf(save: Pick<Save, 'seed'>, sent: Sent, go: number): { about: string, day: number }[] {
  const { first, next, later } = numbers.writesAfter
  const dice = createDice({ seed: save.seed, day: sent.day }, `printer-${sent.place}-${go}`)
  const on = ([soonest, latest]: number[]) => sent.day + dice.int(soonest!, latest!)
  const all = [{ news: firstNews(sent), day: on(first) }, { news: 'next', day: on(next) }, { news: 'later', day: on(later) }]
  return (go === 1 ? all : all.slice(0, 1)).map(({ news, day }) => ({ about: `${sent.place}:${go}:${news}`, day }))
}

/** What they made, and what they made after that. The one that has waited longest comes first. */
export const printLetters: LetterKind = {
  kind: PRINT,
  due: (_village, save) => {
    const all = farPlaces.flatMap(({ id }) => sentTo(save, id).flatMap((sent, index) => newsOf(save, sent, index + 1)))
    return all.filter(({ day }) => day <= save.day).sort((one, other) => one.day - other.day).map(({ about }) => about)
  },
  isKnown: about => readPrintLetter(about) !== null,
}

/** Everything about printers that you have read, from everywhere or from the one place. There come to be a hundred letters, so only those are read again. */
function printLettersRead({ letters }: Letters, place = ''): PrintLetter[] {
  const from = place ? `${PRINT}:${place}:` : `${PRINT}:`
  return letters.filter(({ id, isRead }) => isRead && id.startsWith(from)).flatMap(({ id }) => readPrintLetter(aboutWhat(id).about) ?? [])
}

/** What a letter says they made first, and not how it is going. */
const isFirst = ({ go, news }: PrintLetter) => go === 1 && news !== 'next' && news !== 'later'

/** What they made first, once you have read about it. Nothing until then. */
export const firstMade = (save: Letters, place: string): News | null => printLettersRead(save, place).find(isFirst)?.news ?? null

/** Gone, and they have not written about it yet, or you have not read it. */
export function isOnItsWay(save: SoFar, place: string): boolean {
  const gone = sentTo(save, place).length
  return gone > 0 && !printLettersRead(save, place).some(({ go }) => go === gone)
}

/** Everywhere that has written to you, in the order the map has them. */
export function hasWritten(save: Letters): Far[] {
  const from = new Set(save.letters.filter(({ isRead }) => isRead).map(({ id }) => aboutWhat(id)).flatMap(({ kind, about }) => kind === 'away' ? [awayLetter(Number(about)).place] : []))
  return farPlaces.filter((_, index) => from.has(index))
}

/** How many of the places have a printer, and have told you what they made. */
export const printersOutThere = (save: Letters): number => new Set(printLettersRead(save).filter(isFirst).map(({ place }) => place)).size

/** What has come for your shelf. */
export function giftsCome({ letters }: Letters): string[] {
  const read = new Set(letters.filter(({ isRead }) => isRead).map(({ id }) => id))
  return farPlaces.flatMap(({ id, gift }) => gift && read.has(`${PRINT}:${id}:1:next`) ? [gift] : [])
}

/** The printer, the journey, and what goes in the crate with it. */
export function sendingCosts({ plastics }: Village, place: string, spools: readonly PlasticId[]): number {
  return spools.reduce((sum, spool) => sum + plastics.find(({ id }) => id === spool)!.costs, farPlace(place)!.costs)
}

/** One to each place at a time, and there is always at least one spool in with it. */
export function canSend(village: Village, save: Save, place: string, spools: readonly PlasticId[]): boolean {
  return isFarMapUp(save) && hasWritten(save).some(({ id }) => id === place) && !isOnItsWay(save, place)
    && spools.length > 0 && spools.length <= MOST_SPOOLS && new Set(spools).size === spools.length
    && save.cash >= sendingCosts(village, place, spools)
}

/** Paid for, and gone. `name` is what the bedtime page calls it. */
export function sendPrinter(village: Village, save: Save, place: string, spools: readonly PlasticId[], name: string): Save {
  if (!canSend(village, save, place, spools))
    return save
  return { ...bank(save, { what: 'bought', name, count: 1, money: -sendingCosts(village, place, spools) }), sent: [...save.sent, { place, day: save.day, spools: [...spools] }] }
}
