export interface SoundsConfig {
  minPlayers: number
  rounds: number
  /** Reading your sound in secret, before everyone starts at once. */
  lookMs: number
  performMs: number
  revealMs: number
  /** Points for each right name, and the points lost for each wrong one. */
  rightPoints: number
  wrongPoints: number
}

export const SOUNDS_CONFIG: SoundsConfig = {
  minPlayers: 4,
  rounds: 3,
  lookMs: 6_000,
  performMs: 15_000,
  revealMs: 10_000,
  rightPoints: 2,
  wrongPoints: 1,
}

export function soundsConfigProblems(config: SoundsConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 4)
    problems.push('sounds.minPlayers must be at least 4 (two pairs, or there is nobody to confuse)')
  for (const [name, value] of [['rounds', config.rounds], ['lookMs', config.lookMs], ['performMs', config.performMs], ['revealMs', config.revealMs]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`sounds.${name} must be a positive number`)
  }
  return problems
}
