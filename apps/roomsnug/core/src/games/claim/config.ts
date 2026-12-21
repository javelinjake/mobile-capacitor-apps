import type { DrawingLimits } from '../../strokes'

export interface ClaimConfig {
  minPlayers: number
  /** Claims a game. */
  rounds: number
  /** The evidence, big, before the pads open together. */
  evidenceMs: number
  drawMs: number
  /** After the deadline the server waits this long for the phones' automatic submits. */
  submitGraceMs: number
  /** Each drawing in the gallery. */
  galleryMs: number
  voteMs: number
  roundupMs: number
  awards: string[]
  votePoints: number
  awardPoints: number
  /** Smaller than Doodle Relay's: every drawing goes to every phone for the vote. */
  drawing: DrawingLimits
}

export const CLAIM_CONFIG: ClaimConfig = {
  minPlayers: 3,
  rounds: 2,
  evidenceMs: 5_000,
  drawMs: 25_000,
  submitGraceMs: 1_500,
  galleryMs: 6_000,
  voteMs: 45_000,
  roundupMs: 12_000,
  awards: ['I\'d Pay That', 'I Have Further Questions'],
  votePoints: 1,
  awardPoints: 2,
  drawing: {
    grid: { width: 1000, height: 900 },
    pens: 8,
    widths: 3,
    maxStrokes: 150,
    maxPoints: 2_000,
    maxBytes: 16 * 1024,
    simplifyTolerance: 3,
  },
}

export function claimConfigProblems(config: ClaimConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 3)
    problems.push('claim.minPlayers must be at least 3 (nobody may vote for their own drawing)')
  if (config.awards.length < 1)
    problems.push('claim.awards needs at least one award')
  for (const [name, value] of [['rounds', config.rounds], ['evidenceMs', config.evidenceMs], ['drawMs', config.drawMs], ['galleryMs', config.galleryMs], ['voteMs', config.voteMs], ['roundupMs', config.roundupMs]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`claim.${name} must be a positive number`)
  }
  return problems
}
