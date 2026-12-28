import type { Line } from '../story'
import type { Said } from './words'
import { bits, BITS_A_GO, finds } from '../rules/beach'
import { bitWords, findKinds, findWords, firstBit, firstFind, firstSort, firstSortAlone, firstSpool, foundOnTheBeach, sortedSaying, tenBits, tubsWaiting, woundSaying } from '../story/beach'

const TWO_FIGURES = 88

/** Everything said on the beach and at Dov’s tubs, made as it is said: whatever is found, however many there are, and however the sorting went. */
export function onTheBeach(): Said[] {
  const said = (from: string, says: readonly Line[]): Said[] => says.map(({ words }) => ({ from, words }))
  const written = (from: string, words: readonly string[]): Said[] => words.map(one => ({ from, words: one }))
  return [
    ...bits.flatMap(({ id }) => written(id, [...Object.values(bitWords[id]!), sortedSaying(id, true), sortedSaying(id, false)])),
    ...finds.flatMap(({ id }) => [...written(id, Object.values(findWords[id]!)), ...said(id, foundOnTheBeach(id, 1)), ...said(id, foundOnTheBeach(id, TWO_FIGURES))]),
    ...Object.entries(findKinds).flatMap(([id, words]) => written(id, Object.values(words))),
    ...Object.entries({ firstBit, firstFind, firstSort, firstSortAlone, firstSpool: [true, false].flatMap(firstSpool), tenBits: [tenBits(true, false), tenBits(false, false), tenBits(true, true)].flat(), tubsWaiting: [0, BITS_A_GO - 1].flatMap(count => [true, false].flatMap(isHere => tubsWaiting(count, isHere))) }).flatMap(([id, says]) => said(id, says)),
    ...written('winding', Array.from({ length: BITS_A_GO + 1 }, (_, right) => woundSaying(right, right % 2 === 0))),
  ]
}
