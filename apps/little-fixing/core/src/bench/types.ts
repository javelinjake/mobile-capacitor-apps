import type { BenchResult, Part, Save, SkillId, Village } from '../rules/types'

/** What a small game at the bench is given to begin with. */
export interface BenchStart {
  village: Village
  save: Save
  part: Part
  /** The printer it is about to go on. Only a first layer needs to know: every printer has a bed of its own. */
  printer?: string
}

/**
 * One small game at the bench. Everything in it is plain data: a page draws the state and sends moves, a test plays it with
 * no page at all, and the same start always begins the same way. `lost` is only for a first layer that never took: that
 * print is gone, and the job is not.
 */
export interface BenchSkill<State, Move> {
  id: SkillId
  begin: (start: BenchStart) => State
  /** The very same state when the move changes nothing. */
  move: (state: State, move: Move) => State
  /** Null until it is settled. */
  result: (state: State) => BenchResult | 'lost' | null
}

/** How well you know a skill: never met, still learning, good enough for a hint, or good enough for "The usual way". */
export type Knack = 'new' | 'learning' | 'hint' | 'usual'
