import type { FeeConfig } from './config'

/** The rules give `easy` or `medium`; a person, or a sport's own content, may say `hard`. */
export type Difficulty = 'easy' | 'medium' | 'hard'

export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard']

export interface Weighed {
  id: string
  fame: number
  relevance: number
  /** A share a person set. It is kept, and the others share what is left. */
  pinned?: number
}

export function difficultyOf(fames: number[], config: FeeConfig): 'easy' | 'medium' {
  const top = [...fames].sort((a, b) => b - a).slice(0, 5)
  return top.length > 0 && top.reduce((sum, f) => sum + f, 0) / top.length >= config.gate.easyTopFive ? 'easy' : 'medium'
}

/** Why a candidate fails before shares are drafted. A null fame means the answer is not in the pool. */
export function gateAnswers(fames: Array<number | null>, config: FeeConfig): string[] {
  const reasons: string[] = []
  if (fames.length < config.gate.minAnswers)
    reasons.push('too-few-answers')
  if (fames.includes(null))
    reasons.push('unknown-entity')
  if (fames.filter(f => f !== null && f >= config.gate.obvious.fame).length < config.gate.obvious.count)
    reasons.push('no-obvious-answers')
  return reasons
}

export function shareWeight(fame: number, relevance: number, config: FeeConfig): number {
  return (fame / 100) ** config.shares.famePower * config.shares.relevance[relevance as 1]
}

/**
 * The share of players expected to give each answer: its part of the total weight, of the share who answer rightly.
 * Never zero (the game refuses it), to four decimal places, and never more than that share in all. A pinned share is
 * kept as it is, and the others share what it leaves.
 */
export function draftShares(answers: Weighed[], difficulty: Difficulty, config: FeeConfig): Map<string, number> {
  const { floor } = config.shares
  const pinned = answers.filter(a => a.pinned !== undefined)
  const spread = spreadShares(answers.filter(a => a.pinned === undefined), Math.max(0, (config.shares.correctRate[difficulty] ?? config.shares.correctRate.medium) - pinned.reduce((sum, a) => sum + a.pinned!, 0)), floor, config)
  return new Map(answers.map(a => [a.id, a.pinned ?? spread.get(a.id)!]))
}

function spreadShares(answers: Weighed[], rate: number, floor: number, config: FeeConfig): Map<string, number> {
  const weights = answers.map(a => shareWeight(a.fame, a.relevance, config))
  const total = weights.reduce((sum, w) => sum + w, 0)
  const raw = weights.map(w => (total > 0 ? (w / total) * rate : 0))
  // What raising the tiny ones to the floor adds comes off the rest, so the sum cannot go over.
  const excess = raw.reduce((sum, s) => sum + Math.max(s, floor), 0) - rate
  const above = raw.reduce((sum, s) => sum + Math.max(0, s - floor), 0)
  const keep = excess > 0 && above > 0 ? 1 - excess / above : 1
  return new Map(answers.map((a, i) => [a.id, Math.max(floor, Math.floor((floor + Math.max(0, raw[i]! - floor) * keep) * 10_000 + 1e-9) / 10_000)]))
}

export function gateShares(shares: number[], config: FeeConfig): string[] {
  const reasons: string[] = []
  if (shares.filter(s => s >= config.gate.marquee.share).length < config.gate.marquee.count)
    reasons.push('no-marquee')
  if (shares.filter(s => s < config.gate.longTail.share).length < config.gate.longTail.count)
    reasons.push('no-long-tail')
  return reasons
}
