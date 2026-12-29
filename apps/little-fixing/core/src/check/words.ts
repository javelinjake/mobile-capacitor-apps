import type { Village } from '../rules/types'
import type { Line, Says } from '../story'
import { FOR_THE_JAR, THINGS } from '../games/apart'
import { BREAKS } from '../games/breaks'
import { DUCKS } from '../games/ducks'
import { rooms } from '../places/rooms'
import { bigDayGiven } from '../play/big-days'
import { setUps } from '../rules/big-day-set-ups'
import { everyPart } from '../rules/items'
import { newSave } from '../rules/save'
import { aCopy, afterAGo, announcements, atTheParty, bathOf, bigDayWords, broughtRound, chats, customers, doingItAgain, duckLines, fill, goesBackwards, heardAtHome, idle, kindWords, mistakeWords, neatNote, neatWords, nest, nobodySays, noRing, orderNotes, partWords, prizeCalled, prizeGoes, propsOff, questWords, rewardWords, ringPrinted, scenes, settleIt, teaches, theySay, told, villageCustomers, villageStories, wentWrong } from '../story'
import { frontWords, notForThem } from '../story/at-the-front'
import * as kerb from '../story/kerb'
import { oddCardWords } from '../story/odd-cards'
import * as plans from '../story/plans'
import * as after from '../story/plans-after'
import { given } from '../story/quests/gifts'
import { cocoaWords } from '../story/villages/great-wobbling/cocoa'
import { sightWords } from '../story/villages/nether-creak/on-the-water'
import { inTheLetters } from './away'
import { onTheBeach } from './beach'
import { inTheBooksWords } from './book'
import { inTheChapters } from './chapters'
import { inTheTin } from './daily'
import { inThePrintLetters } from './sending'
import { inTheSmallThings } from './small-things'
import { yoursToGive } from './yours-to-give'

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
  const everything = everyPart(village).flatMap(({ id }) => partWords[id]?.carry ?? [])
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
    ...Object.entries(questWords).flatMap(([id, { name, asks, asksAgain, about, yes, notNow, steps, answers }]) => [
      ...lines(id, [...asks, ...asksAgain, ...yes, ...notNow]),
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

/** The two games on the pier, and everybody on the edge of the bath. */
function onThePier(): Said[] {
  return [
    ...DUCKS.flatMap(({ id, name, looksLike }) => each(id, [name, looksLike, duckLines[id]])),
    ...[prizeCalled, prizeGoes, bathOf].flatMap(says => each('the pier’s games', Object.values(says))),
    ...Object.entries(nobodySays).flatMap(([game, says]) => each(game, Object.values(says))),
    ...[theySay, afterAGo].flatMap(games => Object.entries(games)).flatMap(([game, says]) => each(game, Object.values(says).flat())),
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

/** What is off the kerb, every bit of it, and how it broke. */
function onTheKerb(): Said[] {
  const { firstUnderArm, underArm, skipEmpty, TAP_ONE, BACK_TO_IT, ALL_OUT, notThat } = kerb
  return [
    ...THINGS.flatMap(thing => [
      ...lines(thing.id, [kerb.theNote(thing), ...kerb.atTheJar(3)]),
      ...each(thing.id, [thing.name, kerb.askWhy(thing), kerb.keptDrawing(thing), ...thing.pieces.flatMap(({ name, says, stuck }) => [name, ...says, kerb.creaks([], [], stuck), kerb.creaks([name], []), kerb.creaks(['something'], [name]), kerb.notYetOut(name)])]),
      ...BREAKS.filter(({ id }) => id === thing.failed.how).map(({ name }) => ({ from: thing.id, words: kerb.rightAnswer(thing, name) })),
    ]),
    ...BREAKS.flatMap(({ id, name, tell, next }) => each(id, [name, tell, next])),
    ...lines('kerb', [...firstUnderArm, ...underArm, ...skipEmpty, ...kerb.putRight(0), ...kerb.putRight(12)]),
    ...each('kerb', [TAP_ONE, BACK_TO_IT, ALL_OUT, ...Object.values(notThat), kerb.forTheJar(FOR_THE_JAR, true), kerb.forTheJar(FOR_THE_JAR, false)]),
  ]
}

/** The village plans, on the board, at each place, and what people say when one is done. */
function onTheBoard(): Said[] {
  return [
    ...Object.entries(plans.planWords).flatMap(([id, { looks, thanks, ...others }]) => each(id, [...Object.values(others), ...Object.values(looks), ...Object.values(thanks)])),
    ...Object.entries(plans.plinthWords).flatMap(([id, says]) => each(id, Object.values(says))),
    ...Object.entries(frontWords).flatMap(([id, { heard, right, wrong }]) => each(`${id} at the stall`, [...heard, right, wrong])),
    ...each('the front of the stall', notForThem),
    ...Object.entries(oddCardWords).flatMap(([id, { title, asks, answers }]) => each(`${id} on the notice board`, [title, asks, ...Object.values(answers).flatMap(answer => Object.values(answer))])),
    ...each('the bench', [...after.onTheBench.map(({ says }) => says), ...after.youSit]),
    ...each('the bus stop roof', after.underTheRoof.map(({ says }) => says)),
    ...each('the raised beds', Object.values(after.inTheBeds)),
    ...Object.entries(after.turnWords).flatMap(([id, { asks, question, options }]) => each(id, [asks.words, question, ...Object.values(options).flatMap(option => Object.values(option))])),
    ...each('plans', [plans.EMPTY_PLINTH, plans.SLIDE_BUSY, plans.BAND_PLAYING, plans.NOT_ASKED_YET, plans.boardIsUp]),
  ]
}

/** What goes by on the pond at Nether Creak, and what became of the cocoa on the way up to the top station. */
function onTheWay(): Said[] {
  return [...each('on the water', Object.values(sightWords)), ...Object.entries(cocoaWords).flatMap(([left, words]) => each(`cocoa, ${left}`, words))]
}

/**
 * Everything that is written down. What the game says with a name or a number put in ("The radio knob: done.") is made as
 * it is said, so `tests/story.spec.ts` measures those, with the longest name there is.
 */
export function villageWords(village: Village): Words {
  const longestThing = [...village.parts, ...village.everyday, ...village.designs].flatMap(thing => village.finishes.map(finish => aCopy(thing, finish))).reduce((best, thing) => thing.length > best.length ? thing : best)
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
      ...Object.entries(villageStories).flatMap(([id, { known, gift, finale }]) => [...each(id, [...Object.values(known), ...Object.values(gift)]), ...lines(id, finale)]),
      ...[...customers, ...villageCustomers].flatMap(({ id, says, does, best, other }) => each(id, [says, does, best, other].map(words => fill(words, { thing: longestThing, who: longestName })))),
      ...orderNotes.flatMap(({ from, note }) => each(from, note ? [from, note] : [from])),
      ...[first, changes, placeBought, gearBought, weatherLines].flatMap(group => Object.entries(group)).flatMap(([id, says]) => lines(id, says)),
      ...Object.entries(rest).flatMap(([id, says]) => isLines(says) ? lines(id, says) : []),
      ...Object.entries(atTheParty).flatMap(([who, words]) => each(who, [words])),
      ...Object.entries(rewardWords).flatMap(([id, words]) => each(id, Object.values(words))),
      ...[heardAtHome, broughtRound].flatMap(group => Object.entries(group)).flatMap(([id, says]) => lines(id, says)),
      ...onTheMaps(village),
      ...atTheBench(village),
      ...inTheQuests(village),
      ...onTheBeach(),
      ...onThePier(),
      ...onTheKerb(),
      ...yoursToGive(),
      ...onTheBigDays(),
      ...inTheChapters(),
      ...inTheLetters(),
      ...inThePrintLetters(),
      ...inTheSmallThings(),
      ...inTheTin(),
      ...onTheBoard(),
      ...onTheWay(),
      ...inTheBooksWords(),
    ],
  }
}
