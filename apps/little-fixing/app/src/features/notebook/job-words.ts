import type { Save, Village, Who } from '@ld/little-fixing-core'
import type { Shown } from '@/game/shown'
import { canGo, find, hasCracked, inASentence, isUnsigned, jobState, nextFor, noteWaiting, rooms, sceneAhead, wantsAnother, wantsYou, whereIs } from '@ld/little-fixing-core'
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
}

/** Every job there is, the first to ask first. */
export function jobsIn(village: Village, { save, goal }: Pick<Shown, 'save' | 'goal'>): Job[] {
  const jobs = save.asked.map(id => jobWords(village, save, id))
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

/** Whoever has something to say to you, somewhere you can walk to. */
function whoElse(village: Village, save: Save): Who[] {
  return wantsYou(village, save).filter((who) => {
    const place = whereIs(village, save, who)
    return place && canGo(save, rooms[place.room].area)
  })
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
function afterAWord(names: readonly string[]): string {
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  return `${list} ${names.length > 1 ? 'are' : 'is'} after a word.`
}

/** For a page with no jobs on it. */
export function emptyWords(save: Save, isWanted: boolean): string {
  if (!isWanted)
    return 'Nobody needs you today. It’s a very clean page.'
  return Object.keys(save.fitted).length === 0 ? 'Nothing written down yet.' : 'Nothing written down today.'
}
