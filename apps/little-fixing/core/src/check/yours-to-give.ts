import type { Said } from './words'
import { allNotices, boardWords, cardEndings, designWords, notTheirs, presentsBring, presentWords, WRONG_LOOK } from '../story'

/** Everything written down about your drawings, about giving somebody one, and on the notice board. */

const each = (from: string, words: readonly string[]): Said[] => words.map(one => ({ from, words: one }))

export function yoursToGive(): Said[] {
  return [
    ...Object.entries(designWords).flatMap(([id, words]) => each(id, Object.values(words))),
    ...Object.entries(presentWords).flatMap(([who, { hint, love, stands }]) => each(`a present for ${who}`, [hint, love, stands.says])),
    ...each('a present', [...Object.values(WRONG_LOOK), ...Object.values(presentsBring), ...[0, 1, 2, 3, 4].map(day => notTheirs('Bex', day))]),
    ...each('the notice board', [...cardEndings, ...allNotices, ...Object.values(boardWords)]),
  ]
}
