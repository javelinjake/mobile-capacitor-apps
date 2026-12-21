export interface WaitConfig {
  minPlayers: number
  rounds: number
  /** The target and the roles, before each round. */
  briefMs: number
  /** The first round is a round number, to get a feel for it. */
  firstTargetMs: number
  /** Later targets are anywhere between these, to the nearest step. */
  minTargetMs: number
  maxTargetMs: number
  targetStepMs: number
  /** How long the clock is shown before it hides. */
  clockShowMs: number
  /** A perfect tap scores this; the score falls to nothing this far either side of the target. */
  perfectPoints: number
  zeroAtMs: number
  /** Distractors from this round on (counting from 0), in a room of at least `distractMinPlayers`. */
  distractFromRound: number
  distractMinPlayers: number
  /** Two distractors a round from this many players. */
  twoDistractorsFrom: number
  revealMs: number
  /**
   * The phone's own timing of a tap is believed when it is at most this much before what the server saw (the time
   * the tap took to arrive), or this much after. Narrow, because here the timing is the whole score: every 100ms of
   * allowance is a few points a doctored phone could claim.
   */
  clientEarlyAllowanceMs: number
  clientLateAllowanceMs: number
}

export const WAIT_CONFIG: WaitConfig = {
  minPlayers: 2,
  rounds: 5,
  briefMs: 6_000,
  firstTargetMs: 10_000,
  minTargetMs: 5_000,
  maxTargetMs: 25_000,
  targetStepMs: 100,
  clockShowMs: 2_000,
  perfectPoints: 100,
  zeroAtMs: 5_000,
  distractFromRound: 2,
  distractMinPlayers: 3,
  twoDistractorsFrom: 6,
  revealMs: 9_000,
  clientEarlyAllowanceMs: 300,
  clientLateAllowanceMs: 150,
}

export function waitConfigProblems(config: WaitConfig): string[] {
  const problems: string[] = []
  for (const [name, value] of [['rounds', config.rounds], ['briefMs', config.briefMs], ['firstTargetMs', config.firstTargetMs], ['zeroAtMs', config.zeroAtMs], ['revealMs', config.revealMs], ['targetStepMs', config.targetStepMs]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`wait.${name} must be a positive number`)
  }
  if (config.minTargetMs <= config.clockShowMs || config.maxTargetMs < config.minTargetMs)
    problems.push('wait targets must be longer than the clock is shown, and the range must be the right way round')
  if (!(config.clientEarlyAllowanceMs >= 0 && config.clientLateAllowanceMs >= 0))
    problems.push('wait client allowances must be zero or more')
  if (config.distractMinPlayers < 3)
    problems.push('wait.distractMinPlayers must be at least 3 (someone has to be left to tap)')
  return problems
}
