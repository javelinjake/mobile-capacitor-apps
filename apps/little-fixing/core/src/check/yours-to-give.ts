import type { Said } from './words'
import { allNotices, boardWords, cardEndings, designWords, NOT_THEIRS, presentsBring, presentWords, wrensMoney, WRONG_LOOK } from '../story'

/** Everything written down about your drawings, about giving somebody one, and on the notice board. */

const each = (from: string, words: readonly string[]): Said[] => words.map(one => ({ from, words: one }))

export function yoursToGive(): Said[] {
  return [
    ...Object.entries(designWords).flatMap(([id, words]) => each(id, Object.values(words))),
    ...Object.entries(presentWords).flatMap(([who, { hint, love, notMine, stands }]) => each(`a present for ${who}`, [hint, love, notMine, stands.says])),
    ...each('a present', [...Object.values(WRONG_LOOK), ...Object.values(presentsBring), ...NOT_THEIRS]),
    ...each('the notice board', [...cardEndings, ...wrensMoney, ...allNotices, ...Object.values(boardWords)]),
  ]
}
