import type { SkillId, SkillsConfig } from './config-skills'
import type { Position } from './positions'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { SKILL_IDS } from './config-skills'

export { SKILL_IDS, type SkillId, type SkillsConfig } from './config-skills'

interface Rules { skills: SkillsConfig }

/** A skill a player has unlocked: which, and how far (1 to 3). Carried on a fielded player. */
export interface FieldedSkill {
  id: SkillId
  level: number
}

/** A skill counting for a line-up: the best level of it among the starters, and where that starter plays. */
export interface ActiveSkill extends FieldedSkill {
  /** The size of the effect at that level (`values[level − 1]`). */
  value: number
  /** The slot of the starter it comes from. */
  slot: number
}

/** The skills a player of this position can be dealt: theirs and the ones anyone can have, in a fixed order. */
function skillsFor(position: Position, config: Rules): SkillId[] {
  return SKILL_IDS.filter(id => config.skills.defs[id].positions.some(entry => entry === position || entry === 'any'))
}

/** A footballer's skill: hand-picked for the Stars and Legends (`skills.byPlayer`), drawn from their id for the rest. */
export function skillOf(player: { id: string, position: Position }, config: Rules): SkillId {
  const picked = config.skills.byPlayer[player.id]
  if (picked)
    return picked
  return createRng(hashSeed('skill', player.id)).pick(skillsFor(player.position, config))
}

/** The level a card's stars give its skill: 0 below `unlockStars`, then 1, 2 and 3. */
export function skillLevel(stars: number, config: Rules): number {
  return Math.max(0, Math.min(3, stars - config.skills.unlockStars + 1))
}

/** The skill a card brings to a line-up, or undefined until it unlocks. */
export function cardSkill(card: { stars: number }, player: { id: string, position: Position }, config: Rules): FieldedSkill | undefined {
  const level = skillLevel(card.stars, config)
  return level > 0 ? { id: skillOf(player, config), level } : undefined
}

export function skillValue(id: SkillId, level: number, config: Rules): number {
  return level > 0 ? config.skills.defs[id].values[Math.min(3, level) - 1] : 0
}

/** The skills that count for a line-up: each skill once, at the best level among the starters (a tie, the first slot). */
export function activeSkills(players: ReadonlyArray<{ skill?: FieldedSkill } | null>, config: Rules): ActiveSkill[] {
  const best = new Map<SkillId, ActiveSkill>()
  players.forEach((player, slot) => {
    const skill = player?.skill
    if (!skill || skill.level < 1)
      return
    const held = best.get(skill.id)
    if (!held || skill.level > held.level)
      best.set(skill.id, { ...skill, value: skillValue(skill.id, skill.level, config), slot })
  })
  return SKILL_IDS.flatMap(id => (best.has(id) ? [best.get(id)!] : []))
}

/** The value of one skill among those that count, or 0 if none of the starters has it. */
export function teamValue(skills: readonly ActiveSkill[], id: SkillId): number {
  return skills.find(skill => skill.id === id)?.value ?? 0
}

/**
 * Roughly what the skills that count are worth to a line-up, as a share of its score: what auto pick adds to a
 * group's score to weigh skills against rating. Goals expected one way or the other are turned into rating points by
 * the match's own `doublingGap` (`doublingGap` points of strength double the goals). Skills that pay off away from the
 * league match (Clinical, Arcade ace, Crowd favourite) count a little, so they settle a tie and never cost strength.
 */
export function skillWorth(skills: readonly ActiveSkill[], average: number, config: Rules & { chemistry: { bonusPerPip: number }, match: { doublingGap: number } }): number {
  if (skills.length === 0 || average <= 0)
    return 0
  const toShare = (goals: number) => (config.match.doublingGap * Math.log2(goals)) / (2 * average)
  let worth = 0
  for (const skill of skills) {
    const v = skill.value
    switch (skill.id) {
      case 'captain': worth += v
        break
      case 'engine': worth += v / 5
        break
      case 'sweeper':
      case 'overlap': worth += v / 10
        break
      case 'playmaker': worth += v * config.chemistry.bonusPerPip
        break
      case 'poacher': worth += toShare(1 + v)
        break
      case 'shotStopper':
      case 'wall': worth += toShare(1 / (1 - v))
        break
      default: worth += 0.001 * skill.level
    }
  }
  return worth * config.skills.pickWeight
}

/**
 * The value of a skill in the line-up that played the last league match (0 if nobody in it had it): Arcade ace on the
 * arcade's tokens, Crowd favourite on the stadium's coins, Clinical on a Big Chance. The line-up on screen does not
 * count, so swapping a player in just to collect does nothing.
 */
export function playedValue(state: { played: { skills: readonly FieldedSkill[] } | null }, id: SkillId, config: Rules): number {
  const level = Math.max(0, ...(state.played?.skills ?? []).filter(skill => skill.id === id).map(skill => skill.level))
  return skillValue(id, level, config)
}

/** The skill's line for a card: "Rivals expect 5% fewer goals". */
export function describeSkill(id: SkillId, level: number, config: Rules): string {
  const value = skillValue(id, Math.max(1, level), config)
  const shown = id === 'playmaker' ? String(value) : `${Math.round(value * 100)}%`
  return config.skills.defs[id].text.replace('{v}', shown)
}
