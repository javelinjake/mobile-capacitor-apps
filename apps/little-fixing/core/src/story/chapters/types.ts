import type { Who } from '../../rules/types'
import type { Looks, Says } from '../mistakes/types'
import type { Idle } from '../people'
import type { PartWords, Scene } from '../types'
import type { FinaleLine } from '../villages/types'

/** A line each for the story page: when it is next, while you are in it, and once it is over. */
export interface ChapterWords {
  name: string
  before: string
  during: string
  after: string
}

/** Somebody who lives nowhere you have been. */
export interface Stranger {
  name: string
  /** "the bakery, Upper Dribble" */
  place: string
  /** Which picture is on their postcards. */
  picture: string
}

/** What is on the mat. A line at a time, as it is written, and who it is from. */
export interface LetterWords {
  from: Who | Stranger
  /** A postcard has its picture on it. */
  isPostcard?: true
  /** What it is about, for the list of old ones. */
  about: string
  says: readonly string[]
}

/** Every word of a chapter with a story of its own. A village down the line has a `VillageStory` instead. */
export interface ChapterStory {
  words: ChapterWords
  /** For one that is announced: `hasLetter` in `chapters.json`. */
  letter?: LetterWords
  parts: Record<string, PartWords>
  looks: Record<string, Looks>
  says: Record<string, Says>
  /** Anybody new, when it could not have come out better. */
  neat: Partial<Record<Who, readonly string[]>>
  /** Anybody new, when they need nothing. */
  people: Partial<Record<Who, Idle[]>>
  /** What it gives everybody else to talk about. */
  atHome: Partial<Record<Who, Idle[]>>
  scenes: Scene[]
  /** Its last scene, over pictures. One of `scenes` opens it. */
  finale?: FinaleLine[]
}
