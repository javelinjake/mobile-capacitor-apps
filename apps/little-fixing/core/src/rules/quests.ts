import type { Month } from './calendar'
import type { AreaId, FinishId, Part, PlasticId, Save, Village, Who } from './types'
import { monthOf } from './calendar'
import { addFinish } from './finishes'
import { find, isDone } from './items'
import { asksToday, canGo, isToMend } from './jobs'
import { FOR_THE_SKERRY, hasMetMerrin } from './other-light'
import { jobWithout } from './printers'
import { printsInASpool } from './rewards'
import { rewarded } from './sets'
import { stamped } from './stamp-card'

/**
 * Side quests: who wants a word, how far you have got, and what you chose. Each one is a list of steps in `quests.json`,
 * and there are six kinds of step and no others, so the next quest anybody writes is data, words and a drawing.
 */

export type Step
  /** Somebody says something. The first step of every quest is one of these, and is where you can say "Not now". */
  = | { kind: 'hear', who?: Who }
  /** Have a look at one of the quest's things. */
    | { kind: 'look', at: string }
  /** Something of the quest's that is out in the village somewhere, to be picked up. */
    | { kind: 'find', at: string }
  /** A part: it goes in the notebook, and is measured, printed, carried and fitted like any repair. */
    | { kind: 'make', part: string }
  /** Two good answers. */
    | { kind: 'choose' }
  /** Hand it over. */
    | { kind: 'give', who?: Who }

/** A place on a map for one of the quest's things. Numbers are tiles: across, down, how wide and how high. */
export type Patch = [x: number, y: number, width: number, height: number]

export interface QuestThing {
  /** What a step calls it, and its name on the map: "message-bottle" is read out as "The message bottle". */
  id: string
  room: string
  at: Patch
  /** Above it, where a tap still means it. */
  tap?: Patch
  /** The part that goes in here. Without one it is only to look at or to pick up. */
  part?: string
  /** The first and the last step it is there for. From when you say yes, and for ever, unless these say so. */
  from?: number
  until?: number
  /** Only after this answer. */
  answer?: string
}

/** What you are given at the end, besides the money for what you made. */
export type Reward = { finish: FinishId } | { design: string } | { spool: PlasticId } | { stamps: number }

export interface Quest {
  id: string
  who: Who
  /** The first day it can come up. */
  from: number
  /** Only in this month, for one about snow. */
  month?: Month
  /** Parts that have to be in first, and scenes that have to have played. */
  needs?: string[]
  seen?: string[]
  steps: Step[]
  answers?: [string, string]
  /** The answers that take what you made somewhere you cannot look at it: out to sea, or off on somebody’s wrist. */
  takenAwayBy?: string[]
  things: QuestThing[]
  /** Where whoever asked stands to watch each part go in, and which way they look. */
  stands: Record<string, { x: number, y: number, facing: 'up' | 'down' | 'left' | 'right' }>
  gives: Reward
}

export interface Quests {
  /** The most that wait for you at once: the ones you have said yes to, and the people who want a word. */
  atOnce: number
  /** Mornings before somebody you said "Not now" to asks again: after the first, after the second, and after every one from then on. */
  asksAgainAfter: number[]
  /** Once you have said "Not now" to one this many times, nobody mentions it but whoever asked. */
  quietAfter: number
  /**
   * What keeps them fair, for `check`. What a finish or a design is worth and what a stamp is, in pounds, the most that one
   * may come to beside the one before it, either way, and the most that any may come to.
   */
  worth: { present: number, stamp: number, apart: number, most: number }
  /** What you get in place of a design you already have. */
  insteadOfADesign: { finish: FinishId }
  list: Quest[]
}

const isFound = <Kept>(kept: Kept | undefined): kept is Kept => kept !== undefined

export function findQuest(village: Village, id: string): Quest | null {
  return village.quests.list.find(quest => quest.id === id) ?? null
}

/** The quest a part belongs to, or null for a repair. */
export function questOf(village: Village, partId: string): Quest | null {
  return village.quests.list.find(({ steps }) => steps.some(step => step.kind === 'make' && step.part === partId)) ?? null
}

/** How many steps are behind you. None until you have said yes. */
export const stepsDone = (save: Save, id: string): number => save.quests[id]?.step ?? 0

export const isOver = (save: Save, { id, steps }: Quest): boolean => stepsDone(save, id) >= steps.length
export const isUnderWay = (save: Save, quest: Quest): boolean => stepsDone(save, quest.id) > 0 && !isOver(save, quest)

/** The step you are on, or null when you have not said yes, or it is all done. */
export function stepOf(save: Save, quest: Quest): Step | null {
  return isUnderWay(save, quest) ? quest.steps[stepsDone(save, quest.id)]! : null
}

/** What you chose, for good. The maps, the words and the pictures all ask this. */
export const answerTo = (save: Save, id: string): string | undefined => save.quests[id]?.answer

/** The ones you have said yes to and not finished, the longest first. */
export function underWay(village: Village, save: Save): Quest[] {
  return village.quests.list.filter(quest => isUnderWay(save, quest)).sort((one, other) => save.quests[one.id]!.day - save.quests[other.id]!.day)
}

/** Whether what you made has gone from where you put it, so there is nothing of it to see. */
export function isTakenAway(village: Village, save: Save, partId: string): boolean {
  if (partId === FOR_THE_SKERRY)
    return hasMetMerrin(save)
  const quest = questOf(village, partId)
  return quest !== null && isOver(save, quest) && (quest.takenAwayBy ?? []).includes(answerTo(save, quest.id) ?? '')
}

const partsOf = (village: Village, { steps }: Quest): Part[] => steps.flatMap(step => step.kind === 'make' ? [find(village, step.part)] : [])

/**
 * Nobody can mend or do again what has gone off for good, so nothing about it is left to do: not in the notebook, not on
 * its way to splitting, and no spare of it on a plate or a printer, on the shelf or in your hands, where it would have nowhere to go.
 */
export function letGoOfTheGone(village: Village, save: Save): Save {
  const gone = new Set(village.quests.list.flatMap(quest => partsOf(village, quest)).map(({ id }) => id).filter(id => isTakenAway(village, save, id)))
  if (gone.size === 0)
    return save
  const isHere = (part: string) => !gone.has(part)
  return {
    ...save,
    asked: save.asked.filter(isHere),
    found: save.found.filter(isHere),
    cracks: save.cracks.filter(({ part }) => isHere(part)),
    printers: save.printers.map(printer => printer.job ? { ...printer, job: jobWithout(printer.job, ({ part }) => isHere(part)) } : printer),
    plates: save.plates.map(plate => ({ ...plate, things: plate.things.filter(({ item }) => isHere(item)) })).filter(({ things }) => things.length > 0),
    shelf: save.shelf.filter(({ part }) => isHere(part)),
    carrying: save.carrying.filter(({ part }) => isHere(part)),
  }
}

/** Whether this thing is on its map yet, or still. */
export function isShown(save: Save, quest: Quest, { from = 1, until = quest.steps.length, answer }: QuestThing): boolean {
  const done = stepsDone(save, quest.id)
  return done >= from && done <= until && (answer === undefined || answer === answerTo(save, quest.id))
}

/** Everywhere you have to be able to walk to: where they ask, and where everything goes. */
function areasOf(village: Village, quest: Quest): AreaId[] {
  return partsOf(village, quest).flatMap(({ area, askAt }) => askAt ? [area, askAt] : [area])
}

/** How many times you have said "Not now" to this one. A village from before anybody counted has said it once. */
export function timesLeft(save: Save, id: string): number {
  const said = save.quests[id]
  return said && said.step === 0 ? said.nos ?? 1 : 0
}

/** You have turned this one down often enough to mean it. */
const hasHadEnough = (village: Village, save: Save, { id }: Quest) => timesLeft(save, id) >= village.quests.quietAfter

/** The day they ask again, for one you have said "Not now" to. Longer each time, because by then you have had the chance to think. */
function asksAgainOn(village: Village, save: Save, id: string): number {
  const { asksAgainAfter: waits } = village.quests
  return save.quests[id]!.day + waits[Math.min(timesLeft(save, id), waits.length) - 1]!
}

/** Its day has come, there is nothing in the way, and Dov sells the nylon if it takes any. */
function isDue(village: Village, save: Save, quest: Quest): boolean {
  const { id, from, month, needs = [], seen = [] } = quest
  return stepsDone(save, id) === 0
    && save.day >= from
    && (month === undefined || month === monthOf(save.day))
    && (timesLeft(save, id) === 0 || save.day >= asksAgainOn(village, save, id))
    && needs.every(part => isDone(village, save, part))
    && seen.every(scene => save.seen.includes(scene))
    && areasOf(village, quest).every(area => canGo(save, area))
    && partsOf(village, quest).every(part => isToMend(village, save, part))
}

/** Somebody with a repair to ask you for, or waiting for one, has enough on their mind. */
function hasARepair(village: Village, save: Save): (who: Who) => boolean {
  const asking = asksToday(village, save).map(({ who }) => who)
  const waiting = save.asked.map(id => find(village, id)).filter(({ comesFrom }) => !comesFrom).map(({ who }) => who)
  const busy = new Set([...asking, ...waiting])
  return who => busy.has(who)
}

/** Nobody starts anything on the night the light comes back. */
const isTheNight = (save: Save) => save.fitted['lens-gear']?.day === save.day

/**
 * Who would like a word about a side quest, now. Never so many that more than two are waiting, and nobody at all on a day
 * you have already said yes to one. The ones that have to be done this month come first, or they would wait a year, and one
 * you have turned down twice comes after everybody else’s.
 */
export function questsOffered(village: Village, save: Save): Quest[] {
  const { atOnce, list } = village.quests
  const startedToday = list.some(({ id }) => stepsDone(save, id) > 0 && save.quests[id]!.day === save.day)
  const room = atOnce - list.filter(quest => isUnderWay(save, quest)).length
  if (startedToday || room <= 0 || isTheNight(save))
    return []
  const due = list.filter(quest => isDue(village, save, quest))
  if (due.length === 0)
    return []
  const isBusy = hasARepair(village, save)
  const inTurn = due.filter(({ who }) => !isBusy(who))
    .sort((one, other) => Number(hasHadEnough(village, save, one)) - Number(hasHadEnough(village, save, other)) || Number(!one.month) - Number(!other.month))
  return inTurn.filter((quest, index) => inTurn.findIndex(({ who }) => who === quest.who) === index).slice(0, room)
}

/** "I’ll have a look." */
export function takeQuest(village: Village, save: Save, id: string): Save {
  const quest = questsOffered(village, save).find(offered => offered.id === id)
  return quest ? arrive(village, { ...save, quests: { ...save.quests, [id]: { step: 0, day: save.day } } }, quest) : save
}

/** "Not now." They ask again another day, and in the meantime somebody else can. */
export function leaveQuest(village: Village, save: Save, id: string): Save {
  if (!questsOffered(village, save).some(quest => quest.id === id))
    return save
  return { ...save, quests: { ...save.quests, [id]: { step: 0, day: save.day, nos: timesLeft(save, id) + 1 } } }
}

/** The ones you have said "Not now" to and not come back to, the oldest first. */
export function forAnotherDay(village: Village, save: Save): Quest[] {
  return village.quests.list.filter(({ id }) => timesLeft(save, id) > 0).sort((one, other) => save.quests[one.id]!.day - save.quests[other.id]!.day)
}

/** You have said "Not now" to somebody in the last few mornings. */
export function hasSaidNotNow(village: Village, save: Save): boolean {
  return Object.values(save.quests).some(({ step, day }) => step === 0 && save.day < day + village.quests.asksAgainAfter[0]!)
}

/**
 * The new ones worth sending you to, or getting you out of bed for. One "Not now" and that is nobody’s for a few mornings:
 * with a dozen of them due, nobody could have a lie-in without refusing them all. And never one you have turned down
 * twice. Whoever has one still has it, with a bubble over their head for when you walk by.
 */
export function questsToMention(village: Village, save: Save): Quest[] {
  return hasSaidNotNow(village, save) ? [] : questsOffered(village, save).filter(quest => !hasHadEnough(village, save, quest))
}

/** You chose. It cannot be changed, and it was a good one. */
export function answerQuest(village: Village, save: Save, id: string, answer: string): Save {
  const quest = findQuest(village, id)
  if (!quest || stepOf(save, quest)?.kind !== 'choose' || !quest.answers?.includes(answer))
    return save
  return arrive(village, { ...save, quests: { ...save.quests, [id]: { ...save.quests[id]!, answer } } }, quest)
}

/** The step you are on is done: you heard it, saw it, found it, fitted it or handed it over. Choosing is `answerQuest`. */
export function finishStep(village: Village, save: Save, id: string): Save {
  const quest = findQuest(village, id)
  const step = quest && stepOf(save, quest)
  return step && step.kind !== 'choose' ? arrive(village, save, quest) : save
}

/** A part has gone in. The quest that was waiting for it goes on, and nothing happens for any other. */
export function finishMaking(village: Village, save: Save, partId: string): Save {
  const quest = questOf(village, partId)
  const step = quest && stepOf(save, quest)
  return quest && step?.kind === 'make' && step.part === partId ? finishStep(village, save, quest.id) : save
}

/**
 * On to the next step. A part to make goes in the notebook. After the last one comes what they give you, what you made is gone
 * if you sent it away, and the place it belongs to may have nothing left to put right.
 */
function arrive(village: Village, save: Save, quest: Quest): Save {
  const said = save.quests[quest.id]!
  const after: Save = { ...save, quests: { ...save.quests, [quest.id]: { ...said, step: said.step + 1 } } }
  const next = quest.steps[said.step + 1]
  if (!next)
    return rewarded(village, letGoOfTheGone(village, reward(village, after, giftFor(village, save, quest))))
  return next.kind === 'make' && !after.asked.includes(next.part) ? { ...after, asked: [...after.asked, next.part] } : after
}

/** A design you have already is no present, so then it is something else. */
export function giftFor(village: Village, save: Save, { gives }: Pick<Quest, 'gives'>): Reward {
  return 'design' in gives && save.designs.includes(gives.design) ? village.quests.insteadOfADesign : gives
}

/** Handed over, for a side quest or for a big day. */
export function reward(village: Village, save: Save, gift: Reward): Save {
  if ('design' in gift)
    return { ...save, designs: [...save.designs, gift.design] }
  if ('stamps' in gift)
    return stamped(save, gift.stamps)
  if ('spool' in gift)
    return { ...save, spools: { ...save.spools, [gift.spool]: save.spools[gift.spool] + printsInASpool(save) } }
  return addFinish(village, save, gift.finish)
}

/**
 * Lets go of any quest this version of the game does not have, and of one that could not go on: waiting for a part that is
 * in nobody's notebook, or past a choice with no answer to it. Whoever it was only asks again, so `partsToCome` goes too.
 */
export function tidyQuests(village: Village, save: Save): Save['quests'] {
  const kept = Object.keys(save.quests).map(id => findQuest(village, id)).filter(quest => quest !== null).filter((quest) => {
    const { step: done, answer } = save.quests[quest.id]!
    const step = quest.steps[done]
    const isStranded = done > 0 && step?.kind === 'make' && !save.asked.includes(step.part)
    const hasChosen = quest.steps.slice(0, done).some(({ kind }) => kind === 'choose')
    return !isStranded && hasChosen === (isFound(answer) && Boolean(quest.answers?.includes(answer)))
  })
  return Object.fromEntries(kept.map(({ id, steps }) => {
    const said = save.quests[id]!
    return [id, { ...said, step: Math.min(said.step, steps.length) }]
  }))
}

/** The parts that no quest has got as far as wanting. One left in the notebook, or already in, would stop its quest being asked about. */
export function partsToCome(village: Village, quests: Save['quests']): string[] {
  return village.quests.list.flatMap(({ id, steps }) => steps.flatMap((step, index) => step.kind === 'make' && index > (quests[id]?.step ?? 0) ? [step.part] : []))
}
