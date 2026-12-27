import type { FinaleId, FinaleLine } from '@ld/little-fixing-core'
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

export function lastSceneOf(id: FinaleId): LastScene {
  if (id === 'other-light')
    return { name: chapterWords(id)!.name, lines: chapterStories[id]!.finale!, finale: otherLight }
  return { name: villageCalled(id).name, lines: villageStories[id].finale, finale: finales[id] }
}
