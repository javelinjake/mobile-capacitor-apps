import type { BenchId, Part, Save, Village } from '../rules/types'
import type { Activity } from './activities'
import type { Kind } from './kinds'
import type { Spot } from './walks'
import { asksFor } from '../bench'
import { eveningWith, frontPays, heardTonight, suits } from '../rules/at-the-front'
import { isFromAway, postAway, toPostAway } from '../rules/away'
import { createDice } from '../rules/dice'
import { BEST_ANSWER, stallDay, toPutOut } from '../rules/haggling'
import { houseParts } from '../rules/house'
import { everyPart, find, forSale, isDone } from '../rules/items'
import { ask, asksToday, canFind, fit, giveTicket, isForJob, measure, pickUp, stillToPrint, takeOn } from '../rules/jobs'
import { FOR_THE_SKERRY } from '../rules/other-light'
import { postParcels } from '../rules/parcels'
import { BENCHES, benchInUse } from '../rules/printers'
import { whyNot } from '../rules/printing'
import { finishMaking } from '../rules/quests'
import { putInWindow } from '../rules/regulars'
import { windowHolds } from '../rules/rewards'
import { closeStall, openPitch } from '../rules/stall'
import { beachErrands } from './beach'
import { startJob } from './bench'
import { bigDayErrands } from './big-days'
import { vanErrands } from './by-van'
import { chapterErrands } from './chapters'
import { thingsToGive } from './giving'
import { housewarming } from './housewarming'
import { kerbErrands } from './kerb'
import { partsFor, plasticFor } from './kinds'
import { gamesToPlay } from './on-the-pier'
import { planErrands } from './plans'
import { questErrands } from './quests'
import { printerErrands } from './sending'
import { toBuy } from './shopping'
import { smallErrands } from './small-things'

/** Everything there is to do away from the printers, and what doing it changes. */

export interface Errand {
  /** What it counts as time spent on. */
  on?: Activity
  at: Spot
  /** Real seconds, once you are standing there. */
  seconds: number
  act: (save: Save) => Save
  /** The part that goes in. */
  fits?: string
  /** It gets something mended, and is not only for the money. */
  isRepair?: true
}

/** How fast anybody reads. */
export const LETTERS_A_SECOND = 15

/**
 * Real seconds for each thing. Reading is about 15 letters a second, and most people say one or two boxes of 85. A
 * measuring page is the clue, and then the callipers once or twice. `bench` is one skill: a line of plastic takes eight
 * seconds, and there is something to look at before it. `plate` is laying out one plate, for each way of going about it.
 */
export const TAKES = { ask: 8, find: 6, measure: 18, fit: 9, collect: 2, start: 7, bench: 12, post: 4, plate: { well: 40, lazy: 20, filled: 3, none: 0 }, buy: 8, stall: 50, window: 15, bedtime: 10, morning: 10 }

const as = (on: Activity, all: readonly Errand[]): Errand[] => all.map(errand => ({ ...errand, on }))

/** `asking` is what `whoAsks` says: the first thing everybody would like. */
export function errands(village: Village, save: Save, kind: Kind, asking: readonly Part[]): Errand[] {
  const isWithParcels = save.carrying.some(print => print.for)
  return [
    ...as('fitting', save.carrying.filter(print => !print.for && print.part !== FOR_THE_SKERRY && !isFromAway(print.part)).map(({ part }) => fitting(village, part))),
    ...as('after the light', chapterErrands(village, save, kind)),
    ...as('after the light', planErrands(save, kind)),
    ...as('after the light', printerErrands(village, save, kind)),
    ...as('after the light', smallErrands(village, save, kind)),
    ...as('after the light', housewarming(village, save, kind)),
    ...asking.map(({ id }): Errand => ({ at: `ask-${id}`, seconds: TAKES.ask, on: 'talking', act: now => ask(village, now, id), isRepair: true })),
    ...findable(village, save, kind).map(({ id }): Errand => ({ at: `part-${id}`, seconds: TAKES.find, on: 'talking', act: now => takeOn(village, now, id), isRepair: true })),
    ...as('favours', questErrands(village, save, kind)),
    ...as('big days', bigDayErrands(village, save, kind)),
    ...save.asked.filter(id => !save.measured.includes(id)).map((id): Errand => ({ at: isFromAway(id) ? 'mat' : `part-${id}`, seconds: TAKES.measure, on: 'measuring', act: now => measure(now, id), isRepair: true })),
    ...as('printers', atTheBench(village, save, kind)),
    ...as('the stall', atTheStall(village, save, kind)),
    ...isWithParcels ? [{ at: 'Pat' as const, seconds: TAKES.post, act: postParcels }] : [],
    ...toPostAway(save).length > 0 ? [{ at: 'Pat' as const, seconds: TAKES.post, act: (now: Save) => postAway(village, now), isRepair: true as const }] : [],
    ...vanErrands(village, save, kind),
    ...as('the beach and the pier', beachErrands(save, kind)),
    ...as('the beach and the pier', gamesToPlay(village, save, kind)),
    ...inTheWindow(village, save, kind),
    ...as('presents and cards', thingsToGive(village, save, kind)),
    ...as('taking things apart', kerbErrands(save, kind)),
    ...toBuy(village, save, kind).map(({ at, buy }) => ({ at, seconds: TAKES.buy, act: buy })),
  ]
}

/** Everything broken that they could take on without being asked. For most of them that is only what goes wrong in their own house. */
function findable(village: Village, save: Save, kind: Kind): Part[] {
  const parts = partsFor(village, kind)
  return (kind.finds ? everyPart(village) : houseParts(village)).filter(({ id }) => parts.has(id) && canFind(village, save, id))
}

/** One this player is after, or one the same person will always ask for before one of those. */
function isOnTheWay(village: Village, save: Save, parts: ReadonlySet<string>, { id, who, number }: Part): boolean {
  return parts.has(id) || village.parts.some(later => later.who === who && later.number > number && parts.has(later.id) && !isDone(village, save, later.id))
}

/**
 * What each person asks for: the first thing on their own list and nothing else until it is fitted, the same as when you
 * talk to them in the game. So there is no skipping to the part you came for. Worked out again only when one of the things
 * it turns on has changed, because this is asked every few village minutes of a thousand games.
 */
export function whoAsks(village: Village, parts: ReadonlySet<string>): (save: Save) => readonly Part[] {
  const TURNS_ON = ['day', 'asked', 'fitted', 'open', 'hasTicket', 'place'] as const
  let last: Save | null = null
  let answer: Part[] = []
  return (save) => {
    if (!last || TURNS_ON.some(field => last![field] !== save[field])) {
      const asking = asksToday(village, save)
      const firsts = asking.filter((part, index) => asking.findIndex(({ who }) => who === part.who) === index)
      answer = firsts.filter(part => isOnTheWay(village, save, parts, part))
    }
    last = save
    return answer
  }
}

/** Len holds the ticket out the moment the lever is on, and this player says yes. */
function fitting(village: Village, id: string): Errand {
  return {
    at: `part-${id}`,
    seconds: TAKES.fit,
    fits: id,
    isRepair: true,
    act: (now) => {
      const after = finishMaking(village, fit(village, now, id, createDice(now, `fit ${id}`).next()), id)
      return isDone(village, after, 'tram-lever') ? giveTicket(after) : after
    },
  }
}

/** The travelling printer, at the workbench in the same place as the job. */
function atTheBench(village: Village, save: Save, kind: Kind): Errand[] {
  const travelling = save.printers.find(printer => printer.kind === 'travelling')
  if (!travelling)
    return []
  const inUse = benchInUse(save)
  if (inUse) {
    const made = save.shelf.filter(print => print.bench === inUse && !save.carrying.some(isForJob(print.part)))
    return made.length > 0 && save.carrying.length < save.canCarry
      ? [{ at: `bench-${inUse}`, seconds: TAKES.collect, act: now => made.reduce((after, { part }) => pickUp(after, part, inUse), now), isRepair: true }]
      : []
  }
  return save.asked.flatMap((id): Errand[] => {
    const bench = find(village, id).area as BenchId
    const plastic = plasticFor(village, kind, id)
    if (!BENCHES.includes(bench) || stillToPrint(village, save, id) === 0 || whyNot(village, save, travelling.id, id, plastic, bench))
      return []
    const seconds = TAKES.start + asksFor(village, save, id, travelling.id).length * TAKES.bench
    return [{ at: `bench-${bench}`, seconds, act: now => startJob(village, now, kind, { printer: travelling.id, id, plastic, at: bench }), isRepair: true }]
  })
}

/** Whatever suits who they have heard is out tonight, the dearest there is. Nothing in particular, for somebody who does not care to listen. */
function bestEvening(village: Village, save: Save, kind: Kind) {
  const heard = kind.bench === 'lazy' ? null : heardTonight(village, save)
  const [front] = heard ? toPutOut(save).filter(key => suits(village, save, heard, key)).toSorted((one, other) => frontPays(village, other) - frontPays(village, one)) : []
  return front ? eveningWith(village, save, front) : stallDay(village, save)
}

/** They can tell who wants what, most of the time: whoever wastes their time says the same to everybody. */
function atTheStall(village: Village, save: Save, kind: Kind): Errand[] {
  const pitch = kind.onlyRepairs ? null : openPitch(save)
  if (!pitch || Object.keys(save.stock).length === 0)
    return []
  return [{
    at: pitch.area === 'pier' ? 'stall' : `stall-${pitch.area}`,
    seconds: TAKES.stall,
    act: (now) => {
      const evening = bestEvening(village, now, kind)
      return closeStall(village, now, evening, evening.talkers.map(({ kind: wants }) => kind.bench === 'lazy' ? 'ticket' : BEST_ANSWER[wants]))
    },
  }]
}

/** Three things in Pat’s window, once it is theirs: the dearest there are, which is what there will soon be most money in. */
function inTheWindow(village: Village, save: Save, kind: Kind): Errand[] {
  const holds = windowHolds(save)
  if (holds === 0 || kind.parts !== 'all' || kind.onlyRepairs || save.patsWindow.some(key => key !== null))
    return []
  const dearest = forSale(village, save).toSorted((one, other) => other.sells - one.sells).slice(0, holds)
  return [{ at: 'Pat', seconds: TAKES.window, act: now => dearest.reduce((after, { id }, place) => putInWindow(village, after, place, id), now) }]
}
