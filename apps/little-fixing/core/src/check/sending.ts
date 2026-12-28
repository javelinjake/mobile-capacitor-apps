import type { Said } from './words'
import { gifts } from '../rules/far-gifts'
import { farPlaces } from '../rules/sending'
import { awayPlaces } from '../story/away'
import { couldSend, farName, farShort, farWords, handedOn, ideaWords, passedOn, printerFor, sendingWords, whoSent } from '../story/sending'

/** A printer for somebody else: every place that writes is on Pat’s map, with something to say about it, and room for its pin. */
export function checkSending(places = farPlaces): string[] {
  const [ids, writes] = [places.map(({ id }) => id), awayPlaces.map(({ id }) => id)]
  const isNear = ([x, y]: readonly [number, number], [across, down]: readonly [number, number]) => Math.abs(x - across) < 4 && Math.abs(y - down) < 4
  return [
    ...ids.join() === writes.join() ? [] : ['Pat’s map and the places that write are not the same list, in the same order'],
    ...ids.filter(id => !farWords[id]).map(id => `Nobody has written what “${id}” does with a printer`),
    ...places.flatMap(({ id, gift }) => gift && !gifts.some(one => one.id === gift) ? [`“${id}” sends “${gift}”, and there is no such thing`] : []),
    ...places.flatMap(({ id, at }, index) => places.slice(index + 1).filter(other => isNear(at, other.at)).map(other => `“${id}” and “${other.id}” are on top of each other on Pat’s map`)),
  ]
}

/** Everything written about it, whichever place it is from. */
export function inThePrintLetters(): Said[] {
  const each = (from: string, words: readonly string[]): Said[] => words.map(one => ({ from, words: one }))
  const longest = farPlaces.map(({ id }) => farShort(id)).reduce((best, name) => name.length > best.length ? name : best)
  return [
    ...Object.entries(farWords).flatMap(([id, { made, ...says }]) => each(id, [...Object.values(says), ...Object.values(made), farName(id), printerFor(id), couldSend(farShort(id))])),
    ...handedOn.flatMap(one => each('handed on', passedOn(one))),
    ...each('the ferry hut', ideaWords().says),
    ...gifts.flatMap(({ id, name }) => each(id, [name, whoSent(id)!])),
    ...each('Pat’s map', Object.values(sendingWords).map(words => typeof words === 'string' ? words : words(longest))),
  ]
}
