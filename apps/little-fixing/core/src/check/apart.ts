import type { Pulls, Thing } from '../games/apart'
import { inSight, isFree, isInBits, isOff, isOver, pull, THINGS } from '../games/apart'
import { BREAKS } from '../games/breaks'

/** Checks that every broken thing off the kerb can be taken to bits, and that each is a puzzle of its own. */

const FEWEST_LAYERS = 5
const MOST_LAYERS = 9
/** The picture they all lie on. */
const WIDE = 100
const HIGH = 80

/** What can be pulled, of what can be seen. */
const inReach = (thing: Thing, pulls: Pulls) => inSight(thing, pulls).filter(({ id }) => isFree(thing, pulls, id))

/** Every state it can be in, whatever order you go at it, with some of it still to come off. */
function everyWay(thing: Thing): Pulls[] {
  const seen = new Map<string, Pulls>()
  const waiting: Pulls[] = [[]]
  while (waiting.length > 0) {
    const pulls = waiting.pop()!
    const key = [...pulls].sort().join()
    if (seen.has(key) || isInBits(thing, pulls))
      continue
    seen.set(key, pulls)
    waiting.push(...inReach(thing, pulls).map(({ id }) => pull(thing, pulls, id)))
  }
  return [...seen.values()]
}

/** One that brings another with it, when the other is off already, or something is still holding that. */
function tornOff(thing: Thing, ways: Pulls[]): string[] {
  const torn = ways.flatMap(pulls => inReach(thing, pulls).filter(({ with: other }) => other && (isOff(thing, pulls, other) || !isFree(thing, pulls, other))))
  return [...new Set(torn.map(({ id, with: other }) => `${thing.id}: ${id} brings ${other} with it, when ${other} could not come off by itself`))]
}

/** One that moves along has something to say when it does, and something else when it is off. Nothing waits for a go it never gets. */
function miscounted({ id, pieces }: Thing): string[] {
  return pieces
    .filter(({ says, slides, needs = [] }) => says.length === 0 || (slides && says.length !== 2) || needs.length > says.length)
    .map(piece => `${id}: ${piece.id} has not got one thing to say for every pull`)
}

/** Something on the picture that lies off the edge of it, before anybody has moved it. */
function offTheEdge(thing: Thing): string[] {
  return [...thing.pieces, { id: 'the bit that failed', at: thing.failed.at }]
    .filter(({ at: [x, y, width, height] }) => x < 0 || y < 0 || x + width > WIDE || y + height > HIGH)
    .map(({ id }) => id)
}

function problemsWith(thing: Thing): string[] {
  const { id, pieces, failed } = thing
  const layers = pieces.length + 1
  const ids = pieces.map(piece => piece.id)
  const strangers = pieces.flatMap(piece => [...piece.needs?.flat() ?? [], ...(piece.with ? [piece.with] : [])]).filter(other => !ids.includes(other))
  const wordless = pieces.filter(piece => piece.needs?.some(list => list.length > 0) && !piece.stuck).map(piece => piece.id)
  const isWhole = strangers.length === 0 && new Set(ids).size === ids.length
  // One that names something it has not got would only fall over here, and has been told on already.
  const ways = isWhole ? everyWay(thing) : []
  const stuck = ways.find(pulls => inReach(thing, pulls).length === 0)
  const isCovered = pieces.some(({ at }) => isOver(at, failed.at))
  return [
    ...(layers < FEWEST_LAYERS || layers > MOST_LAYERS ? [`${id} has ${layers} layers, and it should be ${FEWEST_LAYERS} to ${MOST_LAYERS}`] : []),
    ...(stuck ? [`${id} cannot be taken to bits after: ${stuck.join(', ') || 'the start'}`] : []),
    ...tornOff(thing, ways),
    ...miscounted(thing),
    ...(new Set(ids).size < ids.length ? [`${id} has two pieces with one name`] : []),
    ...strangers.map(other => `${id} waits for ${other}, which is not on it`),
    ...wordless.map(piece => `${id}: ${piece} never says what keeps it`),
    ...(BREAKS.filter(kind => kind.id === failed.how).length === 1 ? [] : [`${id} failed in a way nobody has heard of: ${failed.how}`]),
    ...(isCovered ? [] : [`${id}: nothing covers the bit that failed`]),
    ...offTheEdge(thing).map(piece => `${id}: ${piece} is off the edge of the picture`),
  ]
}

/** Two things the same, where every one should have its own. */
function twice(what: string, all: readonly string[]): string[] {
  return all.filter((one, index) => all.indexOf(one) !== index).map(one => `Two things off the kerb have the same ${what}: ${one}`)
}

export function checkApart(things: readonly Thing[] = THINGS): string[] {
  return [
    ...things.flatMap(problemsWith),
    ...twice('trick', things.map(({ trick }) => trick)),
    ...twice('drawing', things.map(({ design }) => design)),
    // Told the same way twice running, it would be the last answer again and not a look.
    ...things.flatMap((thing, index) => thing.failed.how === things[index + 1]?.failed.how ? [`${thing.id} and ${things[index + 1]!.id} failed in the same way, one after the other`] : []),
  ]
}
