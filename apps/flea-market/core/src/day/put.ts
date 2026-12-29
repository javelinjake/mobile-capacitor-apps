import type { Held } from '../goods/things'
import { canPair } from '../goods/things'

export type Board = readonly (Held | null)[]
export type Put = { kind: 'nothing' } | { kind: 'moved' | 'made', board: Board }

/**
 * Puts what is in one space into another. Two the same make the next thing along, and leave the first space empty.
 * Anything else just swaps over.
 */
export function put(board: Board, from: number, to: number, nextId: number): Put {
  const moving = board[from]
  const there = board[to]
  if (!moving || there === undefined || from === to)
    return { kind: 'nothing' }
  const isPair = there !== null && canPair(moving, there)
  const after = [...board]
  after[from] = isPair ? null : there
  after[to] = isPair ? { line: there.line, step: there.step + 1, id: nextId } : moving
  return { kind: isPair ? 'made' : 'moved', board: after }
}
