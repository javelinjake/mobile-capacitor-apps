export interface PictureConfig {
  minPlayers: number
  /** Photos a game. */
  rounds: number
  lookMs: number
  /** Getting into place, with the vibration build-up at the end. */
  poseMs: number
  /** "Hold it!" on every phone while the photo is taken. */
  holdMs: number
  voteMs: number
  settleMs: number
  verdictMs: number
  summaryMs: number
  /** For a brief the room says you pulled off. */
  briefPoints: number
  /** For the photographer, for each brief pulled off in their photo. */
  photographerPoints: number
}

export const PICTURE_CONFIG: PictureConfig = {
  minPlayers: 3,
  rounds: 3,
  lookMs: 10_000,
  poseMs: 30_000,
  holdMs: 5_000,
  voteMs: 20_000,
  settleMs: 1_500,
  verdictMs: 3_500,
  summaryMs: 12_000,
  briefPoints: 2,
  photographerPoints: 1,
}

export function pictureConfigProblems(config: PictureConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 3)
    problems.push('picture.minPlayers must be at least 3 (a photographer and two people to judge)')
  for (const [name, value] of [['rounds', config.rounds], ['lookMs', config.lookMs], ['poseMs', config.poseMs], ['holdMs', config.holdMs], ['voteMs', config.voteMs], ['verdictMs', config.verdictMs], ['summaryMs', config.summaryMs]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`picture.${name} must be a positive number`)
  }
  return problems
}
