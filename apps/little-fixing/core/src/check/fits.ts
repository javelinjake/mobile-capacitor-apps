import type { FitKind } from '../bench/fit'
import type { Part, SkillId, Village } from '../rules/types'
import { MOST_SKILLS } from '../bench/numbers'
import { isInTheGame } from '../bench/skills'
import { everyPart } from '../rules/items'

/** Whether what somebody says about the room a part needs points at one kind of fit, going only by the words. */

/** What says it is this and nothing else: it stays where it is put, it comes on and off, or it goes round. */
const SOUNDS_LIKE: Record<FitKind, string[]> = {
  stays: ['stays on', 'stay on', 'stays put', 'stay put', 'for good', 'never', 'once and for all'],
  slides: ['off', 'slides', 'slide', 'lifts out', 'in and out'],
  turns: ['round', 'turn', 'turns', 'swing', 'swings', 'spin', 'spins'],
}

const POINTS_AT = new Map(Object.entries(SOUNDS_LIKE).flatMap(([kind, all]) => all.map((words): [string, FitKind] => [words, kind as FitKind])))
const LONGEST_FIRST = [...POINTS_AT.keys()].sort((a, b) => b.length - a.length)
const KNOWN_WORDS = new RegExp(`\\b(?:${LONGEST_FIRST.join('|')})\\b`, 'g')

export function suitsFit(clue: string): FitKind[] {
  return [...new Set([...clue.toLowerCase().matchAll(KNOWN_WORDS)].map(([words]) => POINTS_AT.get(words)!))].sort()
}

function checkFit({ name, fit, fitClue = '' }: Part): string[] {
  if (!fit)
    return fitClue ? [`${name} has a clue about its fit, and nothing asks for it`] : []
  const found = suitsFit(fitClue)
  if (found.length === 1 && found[0] === fit)
    return []
  const points = found.length === 0 ? 'nothing the check knows' : found.join(' and ')
  return [`${name}: “${fitClue}” points at ${points}, and it should be ${fit}`]
}

/**
 * What a part has to say about itself before a skill can ask about it. The first layer goes by the printer, and needs
 * nothing. Which way up, a drawing and a board of pegs each have an answer, and those are looked at in `puzzles.ts`. What
 * goes on a plate is in `blocks.ts`.
 */
const GOES_BY: Partial<Record<SkillId, 'fit'>> = { fit: 'fit' }

function checkSkills(part: Part): string[] {
  const { name, skills = [], eachPiece = [], pieces } = part
  const all = [...new Set([...skills, ...eachPiece.flat()])]
  const missing = all.filter(isInTheGame).filter((skill: SkillId) => GOES_BY[skill] && part[GOES_BY[skill]] === undefined)
  return [
    ...missing.map(skill => `${name} asks for ${skill}, and does not say what that goes by`),
    ...skills.length > MOST_SKILLS ? [`${name} asks for ${skills.length} skills, and ${MOST_SKILLS} is the most`] : [],
    ...part.fit && !all.includes('fit') ? [`${name} says how it fits, and never asks`] : [],
    ...pieces && eachPiece.length > 0 && eachPiece.length !== pieces ? [`${name} is in ${pieces} pieces, and there are ${eachPiece.length} in its list of skills`] : [],
  ]
}

/** Everything the bench asks, and every clue it gives, for the sixty and for all the rest. */
export function checkBench(village: Village): string[] {
  return everyPart(village).flatMap(part => [...checkFit(part), ...checkSkills(part)])
}
