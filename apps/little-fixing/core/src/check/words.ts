import type { Village } from '../rules/types'
import type { Line, Says } from '../story'
import { rooms } from '../places/rooms'
import { bigDayGiven } from '../play/big-days'
import { setUps } from '../rules/big-day-set-ups'
import { everyPart } from '../rules/items'
import { newSave } from '../rules/save'
import { announcements, aThing, bigDayWords, chats, customers, doingItAgain, fill, goesBackwards, idle, kindWords, mistakeWords, neatNote, neatWords, nest, noRing, orderNotes, partWords, propsOff, questWords, ringPrinted, scenes, settleIt, teaches, told, villageCustomers, villageStories, wentWrong } from '../story'
import { given } from '../story/quests/gifts'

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
  const everything = everyPart(village).map(({ id }) => partWords[id]!.carry)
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

/** A quest’s own words. What it says about the part to make is in `partWords` with the rest. */
function inTheQuests({ quests }: Village): Said[] {
  return [
    ...Object.entries(questWords).flatMap(([id, { name, asks, about, yes, notNow, steps, answers }]) => [
      ...lines(id, [...asks, ...yes, ...notNow]),
      ...each(id, [name, about]),
      ...steps.filter(step => step.kind !== 'make').flatMap(step => [
        ...each(id, [step.next, step.waiting, ...'label' in step ? [step.label] : [], ...'question' in step ? [step.question] : []]),
        ...'says' in step ? lines(id, step.says) : [],
      ]),
      ...Object.values(answers).flatMap(({ label, about: what, says, ends, after, called }) => [...each(id, [label, what, after, ...called ? [called] : []]), ...lines(id, [...says, ...ends])]),
    ]),
    ...quests.list.flatMap(({ id, who, gives }) => lines(id, given(who, gives))),
  ]
}

const listed = (says: string | readonly string[] | undefined) => [says ?? []].flat()
const everybodys = (says: Says): string[] => Object.values(says).flatMap(listed)

/** A big day’s own words, and what the game says as you are given what there is for it. */
function onTheBigDays(): Said[] {
  return Object.entries(bigDayWords).flatMap(([id, { news, morning, starts, next, asks, brought, lent, things, ends, left, before, during, after, nextDay, missed, prints, answers = {}, also = {} }]) => {
    const { host, ends: gives, prints: toMake } = setUps[id] ?? { host: 'Bex' as const, ends: {}, prints: [] }
    return [
      ...each(id, [morning, starts, next, ...[news, before, during, after, nextDay, missed].flatMap(everybodys)]),
      ...lines(id, [...asks, ...brought, ...lent, ...left, ...Object.values(answers).flat(), ...Object.values(also).flat()]),
      ...each(id, Object.values(things).flatMap(({ label, before: first, after: then }) => [label, first, then])),
      ...each(id, [...Object.values(prints).flatMap(({ carry, about }) => [carry, about]), ...toMake.map(({ name }) => name)]),
      ...Object.values(ends).flatMap(end => [...each(id, [end.inShort, ...[end.after, end.nextDay, end.lastYear].flatMap(everybodys)]), ...lines(id, end.says)]),
      ...Object.values(gives).flatMap(gifts => lines(id, bigDayGiven(host, gifts))),
    ]
  })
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
      ...[...scenes, ...chats, ...announcements].flatMap(({ id, says }) => lines(id, says)),
      ...scenes.flatMap(({ id, leads }) => leads ? each(id, [leads]) : []),
      ...Object.entries(villageStories).flatMap(([id, { known, finale }]) => [...each(id, Object.values(known)), ...lines(id, finale)]),
      ...[...customers, ...villageCustomers].flatMap(({ id, ...says }) => each(id, Object.values(says).map(words => fill(words, { thing: longestThing, price: '£999', who: longestName })))),
      ...orderNotes.flatMap(({ from, note }) => each(from, note ? [from, note] : [from])),
      ...[first, changes, placeBought, gearBought, weatherLines].flatMap(group => Object.entries(group)).flatMap(([id, says]) => lines(id, says)),
      ...Object.entries(rest).flatMap(([id, says]) => isLines(says) ? lines(id, says) : []),
      ...onTheMaps(village),
      ...atTheBench(village),
      ...inTheQuests(village),
      ...onTheBigDays(),
    ],
  }
}
