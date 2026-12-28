import type { Quest, RoomId, Save, Village, VillageId, Who } from '@ld/little-fixing-core'
import type { Shown } from '@/game/shown'
import { canFind, everyPart, find, forAnotherDay, hasBeenTo, hasCracked, inASentence, isDoingAgain, isUnsigned, isVillage, jobState, nextFor, nextForQuest, noteWaiting, questWords, repairsIn, rooms, sceneAhead, stepOf, underWay, villages, wantsAnother, whoElse, whoseIs } from '@ld/little-fixing-core'
import { lowerFirst } from './places'

/** One job, or one side quest, as the notebook has it. */
export interface Job {
  id: string
  /** Nobody when they did not sign it, or when it is something in your own house. */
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
  // With more in your bag, the line goes on to say how many.
  const onIt = all.filter(({ next }) => next === goal || goal.startsWith(`${next}. `))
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
  const { name, count, comesFrom } = find(village, id)
  const [asker, who] = [find(village, id).who, whoseIs(village, save, id)]
  const { words, to } = nextFor(village, save, id)
  const isSecret = isUnsigned(save, id)
  // Nobody asked for it: it went wrong in your own house, and you saw.
  const isYours = comesFrom === 'you'
  const state = jobState(save, id)
  return {
    id,
    who: isSecret || isYours || who !== asker ? null : asker,
    title: `${isYours ? 'At home' : isSecret ? 'A note' : who}: ${lowerFirst(name)}${count ? `, ${count}` : ''}`,
    clue: clueFor(village, save, id),
    next: words,
    isToStart: state === 'asked' || (state === 'measured' && hasCracked(village, save, id)),
    canShow: to !== null,
    isShown: false,
    isFollowed: false,
  }
}

/** Under a job for one more of something that is as good as new. There can be a lot of them once the light is on. */
const ANOTHER = [
  'The first one’s as good as new. This one’s to keep it company.',
  'Nothing’s wrong with the one that’s in. It’s a compliment, really.',
  'The same again. You know the way.',
  'One for the drawer. Everybody has a drawer.',
  'It’s for a friend of theirs. You’re getting talked about.',
  'You’ve still got the drawing. That’s most of the work done.',
] as const

function clueFor(village: Village, save: Save, id: string): string {
  const { clue, pieces } = find(village, id)
  if (isDoingAgain(village, save, id))
    return 'What’s in there works. You’d like to do it better.'
  if (wantsAnother(village, save, id))
    return ANOTHER[everyPart(village).findIndex(part => part.id === id) % ANOTHER.length]!
  const fitted = save.fitted[id]
  if (fitted && hasCracked(village, save, id))
    return `You used ${fitted.plastic}. It’s cracked.`
  return pieces && fitted ? `${clue}. ${fitted.pieces} of ${pieces} pieces are in.` : clue
}

/** "For another day: The wobbly table with Sunita." So that nothing you said “Not now” to is ever lost sight of. Nothing, when there is none. */
export function leftForAnotherDay(village: Village, save: Save): string {
  const left = forAnotherDay(village, save).map(({ id, who }) => `${questWords[id]!.name} with ${who}`)
  return left.length === 0 ? '' : `For another day: ${left.join(', ')}.`
}

/** Who else there is to see, and what nobody will tell you about: the note on the floor of the works, or who has gone on ahead. */
export function elsewhere(village: Village, save: Save, here: RoomId): string {
  const near = afterAWord(whoElse(village, save, here))
  const far = otherEnds(here).filter(({ id }) => id === null || hasBeenTo(save, id)).map(({ id, where }) => afterAWord(whoElse(village, save, id), where))
  const room = noteWaiting(village, save)?.rooms?.[0]
  const ahead = sceneAhead(village, save, here)?.leads
  return [
    ...[near, ...far].filter(words => words !== ''),
    ...(room ? [`There’s something at ${inASentence(rooms[room].name)}.`] : []),
    ...(ahead ? [`${ahead}.`] : []),
  ].join(' ')
}

/** Everywhere that is a ride on the railcar from here. The villages, or home and any other village. */
function otherEnds(here: RoomId): { id: VillageId | null, where: string }[] {
  const { area } = rooms[here]
  const away = villages.filter(({ id }) => id !== area).map(({ id, name }) => ({ id, where: ` at ${name}` }))
  return isVillage(area) ? [{ id: null, where: ' at home' }, ...away] : away
}

/** "Len and Pat are after a word." Nothing, when nobody is. */
export function afterAWord(names: readonly string[], where = ''): string {
  if (names.length === 0)
    return ''
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  return `${list} ${names.length > 1 ? 'are' : 'is'} after a word${where}.`
}

/** For a page with no jobs on it. */
export function emptyWords(village: Village, save: Save, isWanted: boolean): string {
  // The one thing nobody in the village would think to tell you.
  const canLook = everyPart(village).some(({ id }) => canFind(village, save, id)) ? ' Look at anything broken, and it goes in here.' : ''
  if (!isWanted)
    return `Nobody needs you today.${canLook || ' It’s a very clean page.'}`
  return Object.keys(save.fitted).length === 0 ? 'Nothing written down yet.' : `Nothing written down today.${canLook}`
}
