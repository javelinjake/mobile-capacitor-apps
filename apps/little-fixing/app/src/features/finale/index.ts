import type { FinaleId, FinaleLine, VillageId } from '@ld/little-fixing-core'
import type { VillageFinale } from './types'
import { chapterStories, chapterWords, villageCalled, villageStories } from '@ld/little-fixing-core'
import { otherLight } from './other-light'
import { finales } from './villages'

export { finaleFilm } from './film'

/** Everything a last scene needs, whether it is a village’s or a chapter’s. */
export interface LastScene {
  name: string
  lines: FinaleLine[]
  finale: VillageFinale
}

/** The chapters that have one. A new one is a line here. */
const CHAPTERS: Record<Exclude<FinaleId, VillageId>, VillageFinale> = {
  'other-light': otherLight,
}
const isOfAChapter = (id: FinaleId): id is keyof typeof CHAPTERS => Object.hasOwn(CHAPTERS, id)

export function lastSceneOf(id: FinaleId): LastScene {
  if (isOfAChapter(id))
    return { name: chapterWords(id)!.name, lines: chapterStories[id]!.finale!, finale: CHAPTERS[id] }
  return { name: villageCalled(id).name, lines: villageStories[id].finale, finale: finales[id] }
}
