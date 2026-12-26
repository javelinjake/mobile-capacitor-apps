import type { Part, Save } from '@ld/little-fixing-core'
import { hasBeenTo, isDone, village, villages } from '@ld/little-fixing-core'

/** The rows under the sixty: your own house, what side quests had you make, and one for every village down the line. */

export interface PegRow {
  id: string
  name: string
  /** One to a hook, in the order they come up. */
  parts: Part[]
}

const inSet = (id: string) => village.extras.filter(({ set }) => set === id)

/** The four you begin with are on the board itself, with the rest of the sixty. */
const HOUSE: PegRow = { id: 'house', name: 'The rest of your house', parts: inSet('house') }
const QUESTS: PegRow = { id: 'quests', name: 'Side quests', parts: inSet('quests') }
const VILLAGES = villages.map(({ id, name }) => ({ id, name, parts: inSet(id) }))

/** The row a part hangs in. None, for the sixty. */
export const rowOf = ({ id }: Pick<Part, 'id'>): PegRow | null => [HOUSE, QUESTS, ...VILLAGES].find(({ parts }) => parts.some(part => part.id === id)) ?? null

/** The ones that are up: from the first thing to go in the notebook for your house or a side quest, and from the first time you get off the railcar. */
export function rowsUp(save: Save): PegRow[] {
  return [
    ...[HOUSE, QUESTS].filter(({ parts }) => parts.some(({ id }) => save.asked.includes(id) || save.fitted[id])),
    ...VILLAGES.filter(({ id }) => hasBeenTo(save, id)),
  ]
}

/** "3 of 11", beside its name. */
export const countedIn = (save: Save, { parts }: PegRow): string => `${parts.filter(({ id }) => isDone(village, save, id)).length} of ${parts.length}`
