import type { Quest, Save, Village, Who } from '@ld/little-fixing-core'
import type { Shown } from '@/game/shown'
import { canFind, find, hasCracked, inASentence, isDoingAgain, isUnsigned, jobState, nextFor, nextForQuest, noteWaiting, questWords, repairsIn, rooms, sceneAhead, stepOf, underWay, wantsAnother, whoElse } from '@ld/little-fixing-core'
import { lowerFirst } from './places'

/** One job, or one side quest, as the notebook has it. */
export interface Job {
  id: string
  /** Nobody when they did not sign it. */
  who: Who | null
  title: string
  clue: string
  /** The next step, in the same words as the line at the bottom of the screen. */
  next: string
  /** Nothing has been done about it yet: not measured, or cracked and to do again. */
  isToStart: boolean
  /** There is somewhere to walk to. While it prints there is not. */
  canShow: boolean
  /** The one the footprints lead to. */
  isShown: boolean
  /** Because you asked for them, so you can send them away again. */
  isFollowed: boolean
}

/** Every job there is, the first to ask first, and the side quests you have said yes to in a list of their own. */
export function jobsIn(village: Village, { save, goal, following }: Pick<Shown, 'save' | 'goal' | 'following'>): { jobs: Job[], quests: Job[] } {
  const jobs = repairsIn(village, save).map(id => jobWords(village, save, id))
  const quests = underWay(village, save).map(quest => questRow(village, save, quest))
  const all = [...jobs, ...quests]
  // "You’re out of plastic" can be the next step of three jobs at once, and then it is about none of them in particular.
  const onIt = all.filter(({ next }) => next === goal)
  const followed = all.find(({ id }) => id === following)
  const shown = followed ?? (onIt.length === 1 ? onIt[0] : undefined)
  const marked = (job: Job) => job === shown ? { ...job, isShown: true, isFollowed: job === followed } : job
  return { jobs: jobs.map(marked), quests: quests.map(marked) }
}

function questRow(village: Village, save: Save, quest: Quest): Job {
  const { name, about } = questWords[quest.id]!
  const { words, to } = nextForQuest(village, save, quest)
  const step = stepOf(save, quest)!
  return {
    id: quest.id,
    who: quest.who,
    title: `${quest.who}: ${name}`,
    // What it is up against is what tells you which plastic.
    clue: step.kind === 'make' ? clueFor(village, save, step.part) : about,
    next: words,
    isToStart: step.kind !== 'make' || jobState(save, step.part) === 'asked',
    canShow: to !== null,
    isShown: false,
    isFollowed: false,
  }
}

function jobWords(village: Village, save: Save, id: string): Job {
  const { who, name, count } = find(village, id)
  const { words, to } = nextFor(village, save, id)
  const isSecret = isUnsigned(save, id)
  const state = jobState(save, id)
  return {
    id,
    who: isSecret ? null : who,
    title: `${isSecret ? 'A note' : who}: ${lowerFirst(name)}${count ? `, ${count}` : ''}`,
    clue: clueFor(village, save, id),
    next: words,
    isToStart: state === 'asked' || (state === 'measured' && hasCracked(village, save, id)),
    canShow: to !== null,
    isShown: false,
    isFollowed: false,
  }
}

function clueFor(village: Village, save: Save, id: string): string {
  const { clue, pieces } = find(village, id)
  if (isDoingAgain(village, save, id))
    return 'What’s in there works. You’d like to do it better.'
  if (wantsAnother(village, save, id))
    return 'The first one’s as good as new. This one’s to keep it company.'
  const fitted = save.fitted[id]
  if (fitted && hasCracked(village, save, id))
    return `You used ${fitted.plastic}. It’s cracked.`
  return pieces && fitted ? `${clue}. ${fitted.pieces} of ${pieces} pieces are in.` : clue
}

/** Who else there is to see, and what nobody will tell you about: the note on the floor of the works, or who has gone on ahead. */
export function elsewhere(village: Village, save: Save): string {
  const others = whoElse(village, save)
  const room = noteWaiting(village, save)?.rooms?.[0]
  const ahead = sceneAhead(village, save)?.leads
  return [
    ...(others.length > 0 ? [afterAWord(others)] : []),
    ...(room ? [`There’s something at ${inASentence(rooms[room].name)}.`] : []),
    ...(ahead ? [`${ahead}.`] : []),
  ].join(' ')
}

/** "Len and Pat are after a word." */
export function afterAWord(names: readonly string[]): string {
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  return `${list} ${names.length > 1 ? 'are' : 'is'} after a word.`
}

/** For a page with no jobs on it. */
export function emptyWords(village: Village, save: Save, isWanted: boolean): string {
  // The one thing nobody in the village would think to tell you.
  const canLook = village.parts.some(({ id }) => canFind(village, save, id)) ? ' Look at anything broken, and it goes in here.' : ''
  if (!isWanted)
    return `Nobody needs you today.${canLook || ' It’s a very clean page.'}`
  return Object.keys(save.fitted).length === 0 ? 'Nothing written down yet.' : `Nothing written down today.${canLook}`
}
