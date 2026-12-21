/** What a daily goal can count. Shared with the quest chain's lifetime counts (`config-quests.ts`). */
export const GOAL_KINDS = ['openPacks', 'winMatches', 'playCabinets', 'trainPlayers', 'signPlayers', 'collectStadium', 'playChances', 'playChallenge', 'earnMedals', 'gauntletRungs'] as const
export type GoalKind = (typeof GOAL_KINDS)[number]
