import type { Showing } from '../rules/neat'
import type { Part, SkillId } from '../rules/types'
import { fitMistakes } from './fit'

/** The skills that can only go wrong the one way. */
const COMES_OF: Partial<Record<SkillId, Showing>> = { way: 'snapped', shape: 'sticks-out', gears: 'backwards' }

/**
 * Everything you could ever see wrong with a part once it is in, going by what it asks of you. Any of them can be made of
 * the wrong plastic. Every one of these needs words, whichever set the part is from: `check` asks for them.
 */
export function canShow({ skills = [], eachPiece = [], fit }: Part): Showing[] {
  const asks = [...new Set([...skills, ...eachPiece.flat()])]
  return ['droops', ...fit ? fitMistakes(fit) : [], ...asks.flatMap(skill => COMES_OF[skill] ?? [])]
}
