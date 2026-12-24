import type { Mat, MatDetails, MatId, MatKind } from './types'
import { BOARD_MATS } from './board-mats'
import { DART_MATS } from './dart-mats'
import { LUCK_MATS } from './luck-mats'
import { SCORE_MATS } from './score-mats'

const DETAILS: Record<MatId, MatDetails> = { ...BOARD_MATS, ...DART_MATS, ...SCORE_MATS, ...LUCK_MATS }

/** All 40, in the order the cabinet shows them. */
export const MATS: readonly Mat[] = (Object.keys(DETAILS) as MatId[]).map(id => ({ id, ...DETAILS[id] }))
const BY_ID = new Map(MATS.map(mat => [mat.id as string, mat]))

export const MAT_KINDS: readonly MatKind[] = ['board', 'dart', 'score', 'luck']

export const matsOfKind = (kind: MatKind) => MATS.filter(mat => mat.kind === kind)

export const isMatId = (id: string): id is MatId => BY_ID.has(id)

export function matById(id: MatId): Mat {
  return BY_ID.get(id)!
}

/** What a Copycat at this place does: the last mat before it that a second one of would help. Null for nothing yet. */
export function copiedBy(mats: readonly MatId[], place: number): Mat | null {
  const before = mats.slice(0, place).findLast((id) => {
    const mat = matById(id)
    return !mat.copies && !mat.oneIsPlenty
  })
  return before ? matById(before) : null
}

/** Every mat that is doing something, with a Copycat standing as the mat it copies. */
export function matsAtWork(mats: readonly MatId[]): Mat[] {
  return mats.flatMap((id, place) => {
    const mat = matById(id)
    if (!mat.copies)
      return [mat]
    const copied = copiedBy(mats, place)
    return copied ? [copied] : []
  })
}

/** One part of every mat that has it. */
export function partsOf<Part extends keyof Mat>(mats: readonly Mat[], part: Part): NonNullable<Mat[Part]>[] {
  return mats.flatMap(mat => mat[part] === undefined ? [] : [mat[part] as NonNullable<Mat[Part]>])
}

export const sum = (numbers: readonly number[]) => numbers.reduce((total, each) => total + each, 0)
export const product = (numbers: readonly number[]) => numbers.reduce((total, each) => total * each, 1)
