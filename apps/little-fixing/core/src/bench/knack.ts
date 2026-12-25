import type { Save, SkillId } from '../rules/types'
import type { Knack } from './types'
import { KNACK } from './numbers'

/** How well you know a skill, from the neat jobs you have done in it. It only ever goes up. */
export function knackOf({ skills }: Pick<Save, 'skills'>, skill: SkillId): Knack {
  const neat = skills[skill]
  if (neat === undefined)
    return 'new'
  if (neat >= KNACK.usualFrom)
    return 'usual'
  return neat >= KNACK.hintFrom ? 'hint' : 'learning'
}
