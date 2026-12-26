import type { BenchStart } from '../src/bench/types'
import { find } from '../src/rules/items'
import { village } from '../src/rules/village'
import { saveWith } from './save-with'

/** Sitting down at the bench with a job from the village, with only what a test cares about changed. */
export function atTheBench(id: string, changes: Partial<BenchStart['part']> = {}): BenchStart {
  return { village, save: saveWith({ asked: [id], measured: [id] }), part: { ...find(village, id), ...changes } }
}

/** Every move, one after another. */
export function playing<State, Move>(move: (state: State, next: Move) => State, state: State, moves: Move[]): State {
  return moves.reduce(move, state)
}
