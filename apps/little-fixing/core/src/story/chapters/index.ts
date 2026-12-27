import type { VillageId, VillagePerson, Who } from '../../rules/types'
import type { Looks, Says } from '../mistakes/types'
import type { Idle } from '../people'
import type { PartWords, Scene } from '../types'
import type { ChapterStory, ChapterWords, LetterWords } from './types'
import { villageCalled } from '../../rules/villages'
import { villageStories } from '../villages'
import { otherLight } from './other-light'
import { soFar } from './so-far'

export { answerCalled, gapWords, messageWords, SPRAY } from './other-light/messages'
export type { GapWords, LightAnswer, MessageWords } from './other-light/messages'
export { MORE_TO_COME } from './so-far'
export type { ChapterStory, ChapterWords, LetterWords, Stranger } from './types'

/** The words of every chapter with a story of its own. A new one is a folder beside this, and a line here. */
export const chapterStories: Record<string, ChapterStory> = {
  'other-light': otherLight,
}

const stories = Object.values(chapterStories)

export const chapterParts: Record<string, PartWords> = Object.assign({}, ...stories.map(({ parts }) => parts))
export const chapterLooks: Record<string, Looks> = Object.assign({}, ...stories.map(({ looks }) => looks))
export const chapterSays: Record<string, Says> = Object.assign({}, ...stories.map(({ says }) => says))
export const chapterScenes: Scene[] = stories.flatMap(({ scenes }) => scenes)
/** Whoever a chapter brings with it. The check says so if anybody is missing. */
type Newcomer = Exclude<Who, VillagePerson> & 'Merrin'
export const chapterPeople = Object.assign({}, ...stories.map(({ people }) => people)) as Record<Newcomer, Idle[]>
export const chapterNeat = Object.assign({}, ...stories.map(({ neat }) => neat)) as Record<Newcomer, readonly string[]>
/** What everybody else has to say about them, in the order of the chapters. */
export const aboutTheChapters = (who: Who): Idle[] => stories.flatMap(({ atHome }) => atHome[who] ?? [])

/** What the story page says about one. A village has said it all already, for the map. Nothing for one that nobody has written. */
export function chapterWords(id: string): ChapterWords | undefined {
  const village = villageStories[id as VillageId]
  if (!village)
    return chapterStories[id]?.words ?? soFar[id]
  const { nobodyKnows, before, after } = village.known
  return { name: villageCalled(id as VillageId).name, before: nobodyKnows, during: before, after }
}

/** The letter about one, for those that have one. */
export const chapterLetter = (id: string): LetterWords | undefined => chapterStories[id]?.letter
