import type { GameConfig, GameResponse } from '@ld/pixel-pitch-core'
import { currentQuest, dayIndex, questReached } from '@ld/pixel-pitch-core'

/**
 * The Getting started step that brings each part of the club screen in. On a new club's first day a part shows once
 * the chain has come that far, so the first visit is the match, the packs, the quest, the streak and the stadium, and
 * each step adds what it is about. From the second day, or for a club that skipped the chain, everything shows. The
 * stadium card is never held back: it is where coins earned while away are collected, even a few hours in.
 */
export const HUB_STEP = {
  arcade: 'arcade',
  goals: 'calendar',
  challenge: 'matches-3',
  pass: 'matches-3',
  shop: 'matches-3',
  album: 'packs-5',
  transfers: 'packs-5',
} as const

export type HubPart = keyof typeof HUB_STEP

/** A new club on its first day, still on the guided Getting started steps: the screen leads with the step. */
export type FirstVisit = { focus: 'match' | 'streak' | 'stadium' | null } | null

/**
 * Whether the club screen leads with the step to do now, and which card that step is about (the match for a league
 * match step, the streak for the daily reward, the stadium for a stand), to put straight under the quest card so its
 * one action is on the first screen. Null for a returning club (from the second day), past the guided steps, or for a
 * club that skipped the chain: those get the usual order, Ready now first.
 */
export function firstVisit(game: GameResponse, config: GameConfig): FirstVisit {
  const { state } = game.club
  const { firstDay } = state.cups
  if (firstDay >= 0 && dayIndex(game.now, config) > firstDay)
    return null
  const quest = currentQuest(state, game.cards, config)
  if (!quest?.guided)
    return null
  const { kind } = quest.step
  return { focus: kind === 'matches' ? 'match' : kind === 'calendar' ? 'streak' : kind === 'standLevels' ? 'stadium' : null }
}

/** Which parts of the club screen to show now. */
export function hubShows(game: GameResponse, config: GameConfig): (part: HubPart) => boolean {
  const { state } = game.club
  const { firstDay } = state.cups
  const returning = firstDay >= 0 && dayIndex(game.now, config) > firstDay
  return part => returning || questReached(state, game.cards, HUB_STEP[part], config)
}
