export interface NormalConfig {
  minPlayers: number
  /** Problems a game. */
  rounds: number
  discussMs: number
  voteMs: number
  /** Once everyone still here has voted on a claim, it closes this soon. */
  settleMs: number
  verdictMs: number
  summaryMs: number
  /** For a mission the room accepts, and lost for a claim it turns down. */
  acceptedPoints: number
  rejectedPoints: number
}

export const NORMAL_CONFIG: NormalConfig = {
  minPlayers: 3,
  rounds: 2,
  discussMs: 150_000,
  voteMs: 20_000,
  settleMs: 1_500,
  verdictMs: 3_500,
  summaryMs: 15_000,
  acceptedPoints: 3,
  rejectedPoints: 1,
}

export function normalConfigProblems(config: NormalConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 3)
    problems.push('normal.minPlayers must be at least 3 (a claim needs two people to judge it)')
  for (const [name, value] of [['rounds', config.rounds], ['discussMs', config.discussMs], ['voteMs', config.voteMs], ['verdictMs', config.verdictMs], ['summaryMs', config.summaryMs]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`normal.${name} must be a positive number`)
  }
  return problems
}
