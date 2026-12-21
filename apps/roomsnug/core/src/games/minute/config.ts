export interface MinuteConfig {
  minPlayers: number
  questions: number
  answerMs: number
  guessMs: number
  /** Once everyone has tapped Done, the stage closes this long later, unless its time is up sooner. */
  settleMs: number
  /** The reveal waits for the host. If the host goes quiet it moves on after this long. */
  revealIdleMs: number
  /** Points for the closest guesses to the middle answer: first, second, third. Level guesses share a place. */
  guessPoints: number[]
}

export const MINUTE_CONFIG: MinuteConfig = {
  minPlayers: 3,
  questions: 5,
  answerMs: 20_000,
  guessMs: 15_000,
  settleMs: 1_000,
  revealIdleMs: 60_000,
  guessPoints: [3, 2, 1],
}

export function minuteConfigProblems(config: MinuteConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 3)
    problems.push('minute.minPlayers must be at least 3 (a middle answer needs a room)')
  for (const [name, value] of [['questions', config.questions], ['answerMs', config.answerMs], ['guessMs', config.guessMs], ['revealIdleMs', config.revealIdleMs]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`minute.${name} must be a positive number`)
  }
  if (config.guessPoints.length === 0)
    problems.push('minute.guessPoints needs at least one value')
  return problems
}
