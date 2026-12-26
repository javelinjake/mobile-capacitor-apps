import type { RoomId, Save, Village, VillageId, Who } from '@ld/little-fixing-core'
import type { Shown } from '@/game/shown'
import { canFind, everyPart, find, hasBeenTo, hasCracked, inASentence, isUnsigned, isVillage, jobState, nextFor, noteWaiting, rooms, sceneAhead, villages, wantsAnother, whoElse } from '@ld/little-fixing-core'
import { lowerFirst } from './places'

/** One job as the notebook has it. */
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

/** Every job there is, the first to ask first. */
export function jobsIn(village: Village, { save, goal, following }: Pick<Shown, 'save' | 'goal' | 'following'>): Job[] {
  const jobs = save.asked.map(id => jobWords(village, save, id))
  if (following && save.asked.includes(following))
    return jobs.map(job => job.id === following ? { ...job, isShown: true, isFollowed: true } : job)
  // "You’re out of plastic" can be the next step of three jobs at once, and then it is about none of them in particular.
  const onIt = jobs.filter(({ next }) => next === goal)
  return onIt.length === 1 ? jobs.map(job => ({ ...job, isShown: job === onIt[0] })) : jobs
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
  if (wantsAnother(village, save, id))
    return 'The first one’s as good as new. This one’s to keep it company.'
  const fitted = save.fitted[id]
  if (fitted && hasCracked(village, save, id))
    return `You used ${fitted.plastic}. It’s cracked.`
  return pieces && fitted ? `${clue}. ${fitted.pieces} of ${pieces} pieces are in.` : clue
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
function afterAWord(names: readonly string[], where = ''): string {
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
