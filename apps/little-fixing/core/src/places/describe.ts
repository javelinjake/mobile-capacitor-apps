import type { Save } from '../rules/types'
import type { Direction, Tile } from '../rules/walk'
import type { Neighbour } from './looking'
import type { Room, Thing } from './types'
import { ahead } from '../rules/walk'
import { partWords } from '../story/parts'
import { planWords } from '../story/plans'
import { isOrAre } from '../story/told'
import { doorName, doorOn, doorsOf, isThere, ownTiles } from './looking'

/** Where you are, in words, for somebody who is listening rather than looking. */

const NEAR = 6
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six']

const inWords = (count: number) => NUMBERS[count] ?? `${count}`
const inSteps = (count: number) => `${inWords(count)} ${count === 1 ? 'step' : 'steps'}`

/** Two of these make a sentence with where it is: "The flats are", "Mags is". */
interface Seen { name: string, verb: 'is' | 'are', at: Tile }

const steps = (from: Tile, to: Tile) => Math.abs(from.x - to.x) + Math.abs(from.y - to.y)

/** "Three steps left and two up": each way by itself, because that is how you walk it. */
function where(from: Tile, to: Tile): string {
  const across = Math.abs(to.x - from.x)
  const along = Math.abs(to.y - from.y)
  const side = to.x > from.x ? 'right' : 'left'
  const upOrDown = to.y > from.y ? 'down' : 'up'
  if (across + along <= 1)
    return `next to you, ${across ? side : along ? upOrDown : 'right here'}`
  if (!across || !along)
    return `${inSteps(across + along)} ${across ? side : upOrDown}`
  return `${inSteps(across)} ${side} and ${inWords(along)} ${upOrDown}`
}

const asAStart = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

/** "The tram stop", "Bay 1", and for something broken the words the story has for it: "The coffee machine". */
function nameOf({ id, use }: Thing): string {
  if (use.kind === 'part')
    return asAStart(partWords[use.part]!.thing)
  if (use.kind === 'washed-up')
    return 'Something the tide left'
  if (use.kind === 'kerb' && use.from === 'kerb')
    return 'Something with a note on it'
  if (use.kind === 'plan')
    return asAStart(planWords[use.plan].short)
  const words = id.replaceAll('-', ' ')
  return use.kind === 'for-sale' ? asAStart(words) : `The ${words}`
}

/** The flats are, and the stairs up are, but there is only one lens. */
function verbFor(name: string): 'is' | 'are' {
  return name.startsWith('The stairs') ? 'are' : name.endsWith('lens') ? 'is' : isOrAre(name)
}

const nearest = (from: Tile, tiles: readonly Tile[]) => tiles.reduce((best, tile) => steps(from, tile) < steps(from, best) ? tile : best, tiles[0]!)

/** Not the scenery, nor your printers one by one, nor anything that is all under something else. */
function worthNaming(room: Room, save: Save): Thing[] {
  return room.things.filter(thing => thing.use.kind !== 'look' && thing.use.kind !== 'printer' && isThere(save, thing) && ownTiles(room, save, thing).length > 0)
}

/**
 * "The high street. The post office ahead. Len is three steps left and two up." The place, what is in front of you, then
 * the three nearest people, doors and things within six steps. In the middle of nowhere it is the nearest one, however
 * far, so there is always something to walk to.
 */
export function describe(room: Room, save: Save, at: Tile, looking: Direction, people: readonly Neighbour[], hint: string | null): string {
  const front = ahead(at, looking)
  const door = doorOn(room, save, front)
  const around: Seen[] = [
    ...people.map(({ who, at: tile }) => ({ name: who, verb: 'is' as const, at: tile })),
    ...[
      ...doorsOf(room, save).map(other => ({ name: doorName(save, other), at: nearest(at, other.at) })),
      ...worthNaming(room, save).map(thing => ({ name: nameOf(thing), at: nearest(at, ownTiles(room, save, thing)) })),
    ].map(seen => ({ ...seen, verb: verbFor(seen.name) })),
  ]
  const byDistance = around
    .filter(({ at: tile }) => steps(front, tile) > 0)
    .sort((a, b) => steps(at, a.at) - steps(at, b.at))
  const near = byDistance.filter(({ at: tile }) => steps(at, tile) <= NEAR).slice(0, 3)
  const inFront = hint ? [`A: ${hint}.`] : door ? [`${doorName(save, door)} ahead.`] : []
  const worthSaying = near.length + inFront.length > 0 ? near : byDistance.slice(0, 1)
  return [`${room.name}.`, ...inFront, ...worthSaying.map(seen => `${seen.name} ${seen.verb} ${where(at, seen.at)}.`)].join(' ')
}
