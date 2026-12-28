import type { Rattle } from '../rules/small-things'
import type { Said } from './words'
import { FACTS } from '../games/thinking-of'
import { same } from '../places/looking'
import { rooms } from '../places/rooms'
import { findItem } from '../rules/items'
import { SMALL_THINGS_IN_THE_BOOK, smallThings } from '../rules/small-things'
import { village } from '../rules/village'
import { blown, clueWords, evenings, eveningWords, HEARD, hintFor, itIs, lineWords, listenTo, oneLines, PICK_IT_UP, POUR_IT, rattles, spendTheEvening, thisEvening, warm } from '../story/small-things'

/** A gate or a door that is out of the way once it works is nothing you can go up to. */
const isWalkedOver = (part: string) => Object.values(rooms).some(({ things }) => things.some(({ use, clearedBy }) => use.kind === 'part' && use.part === part && clearedBy !== undefined))

/** Whether something else stands in front of the whole of it, now or later: a side quest’s table is on the same tiles as the table. Not on a big day, which has nothing small on it. */
function isBehindSomething(thing: Rattle, id: string): boolean {
  const { things } = rooms[thing.room]
  const index = things.findIndex(one => one.id === id)
  return index >= 0 && things[index]!.at.every(tile => things.slice(0, index).some(({ at, use }) => use.kind !== 'big-day' && at.some(other => same(other, tile))))
}

/** The small things from January to March: each has its words, each is of something there is, and there are enough for two years of them. */
export function checkSmallThings(all = smallThings): string[] {
  const words = { blown, warm, line: oneLines, evening: evenings, rattle: rattles }
  const ids = Object.values(words).flatMap(kind => Object.keys(kind))
  return [
    ...all.filter(({ id, kind }) => !words[kind][id]).map(({ id }) => `Nobody has written “${id}”`),
    ...ids.filter(id => !all.some(thing => thing.id === id)).map(id => `“${id}” has words, and is not in rules/small-things.json`),
    ...all.length > SMALL_THINGS_IN_THE_BOOK ? [] : ['The book asks for more small things than there are'],
    ...all.flatMap((thing) => {
      if (thing.kind === 'blown')
        return [...findItem(village, thing.item) ? [] : [`“${thing.id}” is of “${thing.item}”, and there is no such thing`], ...thing.spots.length === blown[thing.id]?.found.length ? [] : [`“${thing.id}” has a different number of places and lines`]]
      if (thing.kind === 'warm')
        return village.parts.some(({ id }) => id === thing.part) ? isWalkedOver(thing.part) ? [`“${thing.id}” is about “${thing.part}”, and you walk over that once it is mended`] : [] : [`“${thing.id}” is about “${thing.part}”, and there is no such part`]
      if (thing.kind !== 'rattle')
        return []
      const missing = thing.looks.filter(id => !rooms[thing.room].things.some(one => one.id === id && one.use.kind === 'look'))
      return [...missing.map(id => `“${thing.id}” listens to “${id}”, and there is nothing to look at called that`), ...thing.looks.filter(id => isBehindSomething(thing, id)).map(id => `“${thing.id}” listens to “${id}”, and something else can be in front of it`), ...thing.looks.length === rattles[thing.id]?.names.length ? [] : [`“${thing.id}” has a different number of things and names`]]
    }),
  ]
}

/** Everything written about them. */
export function inTheSmallThings(): Said[] {
  const each = (from: string, words: readonly string[]): Said[] => words.map(one => ({ from, words: one }))
  const names = Object.values(rattles).flatMap(({ names }) => names)
  return [
    ...smallThings.flatMap(({ id }) => each(id, [hintFor(id)])),
    ...Object.entries(blown).flatMap(([id, { did, found }]) => each(id, [did, ...found])),
    ...[warm, oneLines, evenings].flatMap(kind => Object.entries(kind)).flatMap(([id, words]) => each(id, Object.values(words))),
    ...Object.entries(rattles).flatMap(([id, { did, mended }]) => each(id, [did, mended])),
    ...each('something rattling', [...names.flatMap(name => [listenTo(name), itIs(name)]), ...Object.values(HEARD).flat()]),
    ...each('the small things', [PICK_IT_UP, POUR_IT, ...smallThings.flatMap(({ who }) => [spendTheEvening(who), thisEvening(who)])]),
    ...each('one line', Object.values(lineWords).flatMap(words => typeof words === 'string' ? words : [words(1), words(12)])),
    ...each('an evening', Object.values(eveningWords).flat()),
    ...(Object.keys(clueWords) as (keyof typeof clueWords)[]).flatMap(clue => each('an evening', [...new Set(village.parts.map(({ id }) => clueWords[clue](FACTS[clue](village, id))))])),
  ]
}
