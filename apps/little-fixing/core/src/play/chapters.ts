import type { Progress } from '../rules/chapters'
import type { Save, Village } from '../rules/types'
import { chapters, progressOf } from '../rules/chapters'
import { isDone } from '../rules/items'
import { chapterWords } from '../story/chapters'

/** The story page: what you have been in, what you are in now, and what is next. */

export interface OnTheStoryPage {
  id: string
  name: string
  progress: Progress
  words: string
  /** How many of the jobs that came with it are in. Nothing for one that is told by places you have already got a page for. */
  jobs?: { done: number, of: number }
}

const SAYS = { 'to-come': 'before', 'now': 'during', 'over': 'after' } as const

/**
 * Every chapter you have begun, in the order they are told, and then the next one there is. That one keeps its name to
 * itself, because the name is half of it. Nothing about any after that: the page says there is more, and leaves it there.
 */
export function storySoFar(village: Village, save: Save): OnTheStoryPage[] {
  const all = chapters.map(chapter => ({ id: chapter.id, progress: progressOf(village, save, chapter) }))
  const begun = all.filter(({ progress }) => progress !== 'to-come')
  const next = all.find(({ progress }) => progress === 'to-come')
  return [...begun, ...next ? [next] : []].map(({ id, progress }) => {
    const words = chapterWords(id)!
    const jobs = village.extras.filter(({ set }) => set === id)
    const isCounted = progress !== 'to-come' && jobs.length > 0
    return { id, progress, ...isCounted ? { jobs: { done: jobs.filter(part => isDone(village, save, part.id)).length, of: jobs.length } } : {}, name: progress === 'to-come' ? 'Next' : words.name, words: words[SAYS[progress]] }
  })
}
