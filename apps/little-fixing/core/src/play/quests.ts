import type { Neighbour } from '../places/looking'
import type { Thing } from '../places/types'
import type { Quest, Step } from '../rules/quests'
import type { Save, Village, Who } from '../rules/types'
import type { AnswerWords, StepWords } from '../story/quests'
import type { Line } from '../story/types'
import type { Outcome } from './outcome'
import { canPutRight } from '../rules/kerb'
import { answerQuest, answerTo, findQuest, finishMaking, finishStep, giftFor, isOver, leaveQuest, questOf, questsOffered, stepOf, stepsDone, takeQuest, timesLeft, underWay } from '../rules/quests'
import { cardWith } from '../rules/stamps-given'
import { partWords } from '../story/parts'
import { questWords } from '../story/quests'
import { given } from '../story/quests/gifts'
import { lookOf } from './bench'
import { putRight } from './kerb'
import { heard, tell } from './outcome'

/**
 * What a side quest does when you press A, talk to somebody or choose. There is one of these for all of them: the steps
 * come from `rules/quests.json` and the words from `story/quests/`, and nothing here knows which quest it is.
 */

/** The first step is the asking, and its words are the quest’s own, so the words for the others start one along. */
const wordsAt = ({ id }: Quest, step: number): StepWords | undefined => questWords[id]!.steps[step - 1]
const wordsNow = (save: Save, quest: Quest) => wordsAt(quest, stepsDone(save, quest.id))
const chosen = (save: Save, { id }: Quest): AnswerWords | undefined => questWords[id]!.answers[answerTo(save, id) ?? '']
const linesOf = (words: StepWords | undefined): Line[] => words && 'says' in words ? words.says : []

/** Whoever this step is with, if it is with anybody. */
function withWhom(step: Step | null, { who }: Quest): Who | null {
  if (step?.kind === 'choose')
    return who
  return step?.kind === 'hear' || step?.kind === 'give' ? step.who ?? who : null
}

const isIn = (people: readonly Neighbour[], who: Who) => people.some(person => person.who === who)

/**
 * What comes next: the choice, if whoever asked is here to talk it over, or the end of it and what they give you. The end
 * is always told, and anybody else who came to see it only speaks if they are in the room.
 */
function carriedOn(village: Village, before: Save, after: Save, quest: Quest, people: readonly Neighbour[]): Pick<Outcome, 'says' | 'then'> {
  if (isOver(after, quest)) {
    const listening = people.length === 0 || isIn(people, quest.who) ? people : [...people, { who: quest.who, at: people[0]!.at }]
    const gift = giftFor(village, before, quest)
    return { says: [...heard(chosen(after, quest)?.ends ?? [], listening), ...given(quest.who, gift, cardWith(village, before, gift))] }
  }
  return stepOf(after, quest)?.kind === 'choose' && (people.length === 0 || isIn(people, quest.who)) ? { says: [], then: { kind: 'quest', quest: quest.id } } : { says: [] }
}

/** The step you are on, done, with what is said about it. */
function stepDone(village: Village, save: Save, quest: Quest, people: readonly Neighbour[]): Outcome {
  const after = finishStep(village, save, quest.id)
  const { says, then } = carriedOn(village, save, after, quest, people)
  return { save: after, says: [...heard(linesOf(wordsNow(save, quest)), people), ...says], ...(then ? { then } : {}) }
}

/** The quest this thing is part of, and what a press of A on it is about. */
function aboutThing(village: Village, save: Save, { id, use }: Thing): { quest: Quest, isNow: boolean, looked: StepWords | undefined } | null {
  const quest = use.kind === 'quest' ? findQuest(village, use.quest) : use.kind === 'part' ? questOf(village, use.part) : null
  // Measuring it and fitting it are the same as for any repair.
  if (!quest || (use.kind === 'part' && save.asked.includes(use.part)))
    return null
  const now = stepOf(save, quest)
  const index = quest.steps.findIndex(step => 'at' in step && step.at === id)
  const hasLooked = index >= 0 && index < stepsDone(save, quest.id)
  return { quest, isNow: now !== null && 'at' in now && now.at === id, looked: hasLooked || (now && index === stepsDone(save, quest.id)) ? wordsAt(quest, index) : undefined }
}

const hasPart = (save: Save, { use }: Thing) => use.kind === 'part' && save.fitted[use.part] !== undefined

/** What A does to one of their things, or null for something that is not theirs, or is waiting for a part like any other. */
export function questThingLabel(village: Village, save: Save, thing: Thing): string | null {
  const about = aboutThing(village, save, thing)
  if (!about)
    return null
  if (about.looked && 'label' in about.looked && !hasPart(save, thing))
    return about.looked.label
  if (thing.use.kind !== 'part')
    return 'Have a look'
  const called = hasPart(save, thing) ? chosen(save, about.quest)?.called : undefined
  const words = called ?? partWords[thing.use.part]!.thing
  return !about.isNow && canPutRight(village, save, thing.use.part) ? `Put ${words} right` : `Look at ${words}`
}

/** A was pressed on one of their things. */
export function pressQuestThing(village: Village, save: Save, thing: Thing, people: readonly Neighbour[]): Outcome | null {
  const about = aboutThing(village, save, thing)
  if (!about)
    return null
  const { quest, isNow, looked } = about
  if (isNow)
    return stepDone(village, save, quest, people)
  if (thing.use.kind === 'part' && canPutRight(village, save, thing.use.part))
    return putRight(village, save, thing.use.part)
  const words = thing.use.kind === 'part' ? partWords[thing.use.part]! : null
  if (words && thing.use.kind === 'part' && hasPart(save, thing)) {
    // What you chose first, because that is what it is for. What is wrong with it is a line of its own, so it can be heard.
    const wrong = lookOf(village, save, thing.use.part)
    return { save, says: tell(chosen(save, quest)?.after ?? words.mended, ...(wrong ? [wrong] : [])) }
  }
  return { save, says: looked ? linesOf(looked) : tell(words?.broken ?? questWords[quest.id]!.about) }
}

/** A part has just gone in. If a quest was waiting for it, on it goes: a part that cracked later is only a repair. */
export function questFitted(village: Village, save: Save, partId: string, people: readonly Neighbour[]): Pick<Outcome, 'save' | 'says' | 'then'> {
  const after = finishMaking(village, save, partId)
  return after === save ? { save, says: [] } : { save: after, ...carriedOn(village, save, after, questOf(village, partId)!, people) }
}

/** The quest somebody is waiting to get on with, this minute. */
const waitingWith = (village: Village, save: Save, who: Who) => underWay(village, save).find(quest => withWhom(stepOf(save, quest), quest) === who)

/** "Give Mags the bottle", or null when there is nothing to give them. */
export function questGiveLabel(village: Village, save: Save, who: Who): string | null {
  const quest = waitingWith(village, save, who)
  const words = quest && wordsNow(save, quest)
  return words?.kind === 'give' ? words.label : null
}

/** What somebody has to say about a side quest: the next step of one, or a new one. */
export function talkQuest(village: Village, save: Save, who: Who): Outcome | null {
  const quest = waitingWith(village, save, who)
  if (quest)
    return stepOf(save, quest)?.kind === 'choose' ? { save, says: [], then: { kind: 'quest', quest: quest.id } } : stepDone(village, save, quest, [{ who, at: { x: 0, y: 0 } }])
  const offered = questsOffered(village, save).find(candidate => candidate.who === who)
  if (!offered)
    return null
  const { asks, asksAgain } = questWords[offered.id]!
  return { save, says: timesLeft(save, offered.id) > 0 ? asksAgain : asks, then: { kind: 'quest', quest: offered.id } }
}

/** How somebody says you have not done it yet. A part to make has its own words, like any repair. */
export function questReminders(village: Village, save: Save, who: Who): string[] {
  return underWay(village, save).filter(quest => quest.who === who).flatMap((quest) => {
    const words = wordsNow(save, quest)
    return words && words.kind !== 'make' ? [words.waiting] : []
  })
}

/** One you said yes to has something in it for you to find or look at, and that can be done at any hour of the day. */
export function hasSomewhereToGo(village: Village, save: Save): boolean {
  return underWay(village, save).some(quest => withWhom(stepOf(save, quest), quest) === null)
}

/** Everybody waiting to hear about one you said yes to. */
export function waitsToHear(village: Village, save: Save): Who[] {
  return underWay(village, save).flatMap(quest => withWhom(stepOf(save, quest), quest) ?? [])
}

/** "I’ll have a look", on its page. */
export function questTaken(village: Village, save: Save, id: string): Outcome {
  const after = takeQuest(village, save, id)
  if (after === save)
    return { save, says: [] }
  const quest = findQuest(village, id)!
  const { then } = carriedOn(village, save, after, quest, [])
  return { save: after, says: questWords[id]!.yes, ...(then ? { then } : {}) }
}

/** "Not now." */
export function questLeft(village: Village, save: Save, id: string): Outcome {
  const after = leaveQuest(village, save, id)
  return after === save ? { save, says: [] } : { save: after, says: questWords[id]!.notNow }
}

/** One of the two answers. Whichever it is, it was a good one. */
export function questAnswered(village: Village, save: Save, id: string, answer: string): Outcome {
  const after = answerQuest(village, save, id, answer)
  if (after === save)
    return { save, says: [] }
  const quest = findQuest(village, id)!
  return { save: after, says: [...questWords[id]!.answers[answer]!.says, ...carriedOn(village, save, after, quest, []).says] }
}
