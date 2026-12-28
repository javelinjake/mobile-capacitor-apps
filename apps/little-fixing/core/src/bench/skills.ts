import type { SkillId } from '../rules/types'
import { fitSkill } from './fit'
import { gearsSkill } from './gears'
import { layerSkill } from './layer'
import { plateSkill } from './plate'
import { shapeSkill } from './shape'
import { waySkill } from './way'

/**
 * The skills that are in the game. A part can name one that is not here, and then nothing asks for it: write its rules in a
 * file of its own and its page in the app, add its line, and every repair that uses it starts asking.
 */
export const SKILLS = {
  fit: fitSkill,
  layer: layerSkill,
  plate: plateSkill,
  way: waySkill,
  shape: shapeSkill,
  gears: gearsSkill,
} satisfies Partial<Record<SkillId, { id: SkillId }>>

export const isInTheGame = (skill: SkillId): skill is keyof typeof SKILLS => Object.hasOwn(SKILLS, skill)

/**
 * When a skill comes up, and it is always the same: how much room it needs, once the last size is written down. The first
 * layer, as the print starts, at the printer it is on. Anything else on the printer's page, before that.
 */
export type Moment = 'measuring' | 'before' | 'starting'

/** In the order they are asked. */
const COMES_UP: readonly [skill: SkillId, moment: Moment][] = [
  ['fit', 'measuring'],
  ['shape', 'before'],
  ['gears', 'before'],
  ['way', 'before'],
  ['plate', 'before'],
  ['layer', 'starting'],
]

export const momentFor = (skill: SkillId): Moment => COMES_UP.find(([id]) => id === skill)![1]

/** The ones in the game, each once, in the order they are asked. */
export function inOrder(skills: readonly SkillId[]): SkillId[] {
  return COMES_UP.map(([id]) => id).filter(id => skills.includes(id) && isInTheGame(id))
}
