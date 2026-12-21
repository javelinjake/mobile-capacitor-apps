import { z } from 'zod'
import { GOAL_KINDS } from './config-goals'
import { rewardSchema } from './config-rewards'

/**
 * What the club counts over its whole life, for the quest chain: everything a daily goal counts, and a few things no
 * goal does. Bumped by `bumpCount`, never reset.
 */
export const COUNT_KINDS = [...GOAL_KINDS, 'merges', 'cupTies', 'kickoffs', 'calendar'] as const
export type CountKind = (typeof COUNT_KINDS)[number]

/**
 * What a quest step measures. The counts above, and a few things read straight from the club: packs ever opened,
 * players in the squad, league matches played, the league tier, and stand levels built.
 */
export const QUEST_KINDS = [...COUNT_KINDS, 'packsOpened', 'squad', 'matches', 'tier', 'standLevels'] as const
export type QuestKind = (typeof QUEST_KINDS)[number]

const questStepSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(QUEST_KINDS),
  /** Reached once the measure is at least this (the tier itself, for `tier`). */
  target: z.number().int().positive(),
  rewards: z.array(rewardSchema).min(1),
  label: z.string().min(1),
  /** The screen the step's button goes to. */
  to: z.string().min(1),
})
export type QuestStep = z.infer<typeof questStepSchema>

/**
 * The quest chain: one step at a time, in order, each paying its rewards when claimed. The first `guidedSteps` are the
 * new player's path: while one of those is open, only the tab it leads to has a badge.
 */
export const questsSchema = z.object({
  guidedSteps: z.number().int().nonnegative(),
  steps: z.array(questStepSchema),
})
export type Quests = z.infer<typeof questsSchema>

// PLACEHOLDER: every target and reward, until the pacing report and playtests settle them.
export const DEFAULT_QUESTS: Quests = {
  guidedSteps: 6,
  steps: [
    { id: 'open-pack', kind: 'packsOpened', target: 1, rewards: [{ kind: 'coins', amount: 300 }], label: 'Open a pack from your shelf', to: '/packs' },
    { id: 'sign', kind: 'squad', target: 6, rewards: [{ kind: 'packs', amount: 1 }], label: 'Sign a player to your squad', to: '/packs' },
    { id: 'first-match', kind: 'matches', target: 1, rewards: [{ kind: 'coins', amount: 500 }], label: 'Kick off your first league match', to: '/club' },
    { id: 'arcade', kind: 'playCabinets', target: 1, rewards: [{ kind: 'energy', amount: 2 }], label: 'Play an arcade game', to: '/arcade' },
    { id: 'calendar', kind: 'calendar', target: 1, rewards: [{ kind: 'gems', amount: 20 }], label: 'Claim your daily reward', to: '/goals' },
    { id: 'first-stand', kind: 'standLevels', target: 1, rewards: [{ kind: 'coins', amount: 1000 }], label: 'Build up a stand', to: '/stadium' },
    { id: 'matches-3', kind: 'matches', target: 3, rewards: [{ kind: 'packs', amount: 1 }], label: 'Play 3 league matches', to: '/club' },
    { id: 'packs-5', kind: 'packsOpened', target: 5, rewards: [{ kind: 'coins', amount: 1500 }], label: 'Open 5 packs', to: '/packs' },
    { id: 'chance', kind: 'playChances', target: 1, rewards: [{ kind: 'gems', amount: 10 }], label: 'Take a Big Chance', to: '/club' },
    { id: 'collect', kind: 'collectStadium', target: 1, rewards: [{ kind: 'packs', amount: 1 }], label: 'Collect your stadium\'s coins', to: '/stadium' },
    { id: 'train', kind: 'trainPlayers', target: 1, rewards: [{ kind: 'coins', amount: 1000 }], label: 'Train a player', to: '/squad?view=train' },
    { id: 'merge', kind: 'merges', target: 1, rewards: [{ kind: 'packs', amount: 2 }], label: 'Merge spare copies into a new star', to: '/squad?view=merge' },
    { id: 'stands-3', kind: 'standLevels', target: 3, rewards: [{ kind: 'coins', amount: 2000 }], label: 'Build 3 stand levels', to: '/stadium' },
    { id: 'challenge', kind: 'playChallenge', target: 1, rewards: [{ kind: 'energy', amount: 2 }], label: 'Play today\'s challenge', to: '/club' },
    { id: 'cup-tie', kind: 'cupTies', target: 1, rewards: [{ kind: 'gems', amount: 20 }], label: 'Play a cup tie', to: '/league' },
    { id: 'matches-8', kind: 'matches', target: 8, rewards: [{ kind: 'starPacks', amount: 1 }], label: 'Play 8 league matches', to: '/club' },
    { id: 'wins-5', kind: 'winMatches', target: 5, rewards: [{ kind: 'coins', amount: 2500 }], label: 'Win 5 league matches', to: '/club' },
    { id: 'promoted', kind: 'tier', target: 2, rewards: [{ kind: 'signing', amount: 1 }], label: 'Win promotion', to: '/league' },
    { id: 'arcade-5', kind: 'playCabinets', target: 5, rewards: [{ kind: 'tokens', amount: 30 }], label: 'Play 5 arcade games', to: '/arcade' },
    { id: 'stands-5', kind: 'standLevels', target: 5, rewards: [{ kind: 'coins', amount: 4000 }], label: 'Build 5 stand levels', to: '/stadium' },
    { id: 'squad-15', kind: 'squad', target: 15, rewards: [{ kind: 'packs', amount: 2 }], label: 'Grow your squad to 15 players', to: '/packs' },
    { id: 'medal', kind: 'earnMedals', target: 1, rewards: [{ kind: 'gems', amount: 15 }], label: 'Earn an arcade medal', to: '/arcade' },
    { id: 'cup-ties-3', kind: 'cupTies', target: 3, rewards: [{ kind: 'starPacks', amount: 1 }], label: 'Play 3 cup ties', to: '/league' },
    { id: 'matches-20', kind: 'matches', target: 20, rewards: [{ kind: 'coins', amount: 5000 }], label: 'Play 20 league matches', to: '/club' },
    { id: 'train-5', kind: 'trainPlayers', target: 5, rewards: [{ kind: 'energy', amount: 3 }], label: 'Train players 5 times', to: '/squad?view=train' },
    { id: 'promoted-2', kind: 'tier', target: 3, rewards: [{ kind: 'gems', amount: 50 }], label: 'Reach Park League 1', to: '/league' },
    { id: 'stands-8', kind: 'standLevels', target: 8, rewards: [{ kind: 'starPacks', amount: 1 }], label: 'Build 8 stand levels', to: '/stadium' },
    { id: 'floodlit', kind: 'tier', target: 4, rewards: [{ kind: 'signing', amount: 1 }], label: 'Reach the Floodlit League', to: '/league' },
  ],
}
