import type { GameConfig, GameResponse } from '@ld/pixel-pitch-core'
import type { useCrewJobs } from './crew-jobs'
import type { CupTies } from './cup-ties'
import type { Quest } from './quests'
import type { ReadyItem } from './ready-now'
import { challengePlayed } from '@ld/pixel-pitch-core'
import { hubShows } from './hub-stage'
import { guidedTab } from './quests'

export type DotPlace = '/club' | '/packs' | '/league' | '/goals'

interface DotInput {
  game: GameResponse
  config: GameConfig
  now: number
  items: readonly ReadyItem[]
  cups: CupTies | null
  crew: ReturnType<typeof useCrewJobs>
  quest: Quest | null
}

/**
 * Which tabs (and the Goals button) have a red dot: only where there is something to take, or a go that is lost if it
 * is not played today. Arcade energy and players ready to merge can wait, so they are in the To do list and have no
 * dot: a dot that is always there says nothing. On the guided first steps only the tab the step leads to has one.
 */
export function tabDots({ game, config, now, items, cups, crew, quest }: DotInput): Record<DotPlace, boolean> {
  const { state } = game.club
  const waits = (...ids: ReadyItem['id'][]) => items.some(item => ids.includes(item.id))
  const guided = guidedTab(quest)
  const dots: Record<DotPlace, boolean> = {
    '/club': items.some(item => item.club && item.badge)
      || state.signings.pending > 0
      || quest?.done === true
      || (!challengePlayed(state, now, config) && hubShows(game, config)('challenge')),
    '/packs': waits('packs'),
    '/league': (cups?.ready ?? 0) > 0 || crew.chest || crew.superGo !== null || crew.clashGo !== null,
    '/goals': waits('goals', 'pass'),
  }
  if (guided !== null) {
    for (const place of Object.keys(dots) as DotPlace[])
      dots[place] = place === guided
  }
  return dots
}
