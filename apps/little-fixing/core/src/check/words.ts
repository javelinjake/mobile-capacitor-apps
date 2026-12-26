import type { Village } from '../rules/types'
import type { Line } from '../story'
import { DUCKS } from '../games/ducks'
import { rooms } from '../places/rooms'
import { newSave } from '../rules/save'
import { afterAGo, aThing, bathOf, chats, customers, doingItAgain, duckLines, fill, goesBackwards, idle, kindWords, mistakeWords, neatNote, neatWords, nest, nobodySays, noRing, orderNotes, partWords, prizeCalled, prizeGoes, propsOff, ringPrinted, scenes, settleIt, teaches, theySay, told, wentWrong } from '../story'

/** One thing somebody says, and where it was written. */
export interface Said {
  from: string
  words: string
}

export interface Words {
  /** Everybody who lives here. Each has to have something for you to mend. */
  people: string[]
  lines: Said[]
}

const each = (from: string, words: readonly string[]): Said[] => words.map(one => ({ from, words: one }))
const lines = (from: string, says: readonly Line[]) => each(from, says.map(({ words }) => words))
const isLines = (value: unknown): value is Line[] => Array.isArray(value)

/** What is written on the maps: things to look at, names of places and doors, and all that is ever in the way of a shut one. */
function onTheMaps(village: Village): Said[] {
  const first = newSave(0)
  // Some doors have something else to say once their own part is fitted.
  const saves = [first, { ...first, open: village.areas.map(({ id }) => id) }]
  return Object.values(rooms).flatMap(({ id, name, things, doors }) => each(id, [
    name,
    ...things.flatMap(({ use }) => use.kind === 'look' ? [use.label, ...use.says, ...[...use.later ?? [], ...use.instead ?? []].flatMap(({ says }) => says)] : []),
    ...doors.flatMap(({ name: door, shut }) => [door, ...saves.flatMap((save) => {
      const reason = shut?.(save)
      return reason && 'says' in reason ? reason.says : []
    })]),
  ]))
}

/** Everything said about the bench, and about how a thing came out. */
function atTheBench(village: Village): Said[] {
  const everything = village.parts.map(({ id }) => partWords[id]!.carry)
  return [
    ...Object.entries(mistakeWords).flatMap(([id, looks]) => each(id, Object.values(looks))),
    ...Object.entries(wentWrong).flatMap(([id, says]) => lines(id, Object.values(says))),
    ...Object.entries(goesBackwards).flatMap(([id, line]) => lines(id, [line])),
    ...[teaches, { neatNote, nest, propsOff, ringPrinted }].flatMap(group => Object.entries(group)).flatMap(([id, says]) => lines(id, says)),
    ...[neatWords, kindWords, { doingItAgain }].flatMap(group => Object.entries(group)).flatMap(([id, says]) => each(id, says)),
    ...each('noRing', Object.values(noRing)),
    ...Object.entries(settleIt).flatMap(([id, words]) => each(id, everything.map(words))),
  ]
}

/** The two games on the pier, and everybody on the edge of the bath. */
function onThePier(): Said[] {
  return [
    ...DUCKS.flatMap(({ id, name, looksLike }) => each(id, [name, looksLike, duckLines[id]])),
    ...[prizeCalled, prizeGoes, bathOf].flatMap(says => each('the pier’s games', Object.values(says))),
    ...[theySay, nobodySays].flatMap(games => Object.entries(games)).flatMap(([game, says]) => each(game, Object.values(says))),
    ...Object.entries(afterAGo).flatMap(([game, says]) => each(game, Object.values(says).flat())),
  ]
}

/**
 * Everything that is written down. What the game says with a name or a number put in ("The radio knob: done.") is made as
 * it is said, so `tests/story.spec.ts` measures those, with the longest name there is.
 */
export function villageWords(village: Village): Words {
  const longestThing = [...village.parts, ...village.everyday].map(aThing).reduce((best, thing) => thing.length > best.length ? thing : best)
  const people = Object.keys(idle)
  const longestName = people.reduce((best, name) => name.length > best.length ? name : best)
  const { first, changes, placeBought, gearBought, weatherLines, ...rest } = told
  return {
    people,
    lines: [
      ...Object.entries(partWords).flatMap(([id, { asks, fitted, watching: _, ...others }]) => [...lines(id, asks), ...lines(id, fitted), ...each(id, Object.values(others))]),
      ...Object.entries(idle).flatMap(([who, says]) => each(who, says.map(line => line.says))),
      ...[...scenes, ...chats].flatMap(({ id, says }) => lines(id, says)),
      ...scenes.flatMap(({ id, leads }) => leads ? each(id, [leads]) : []),
      ...customers.flatMap(({ id, ...says }) => each(id, Object.values(says).map(words => fill(words, { thing: longestThing, price: '£999', who: longestName })))),
      ...orderNotes.flatMap(({ from, note }) => each(from, note ? [from, note] : [from])),
      ...[first, changes, placeBought, gearBought, weatherLines].flatMap(group => Object.entries(group)).flatMap(([id, says]) => lines(id, says)),
      ...Object.entries(rest).flatMap(([id, says]) => isLines(says) ? lines(id, says) : []),
      ...onTheMaps(village),
      ...atTheBench(village),
      ...onThePier(),
    ],
  }
}
