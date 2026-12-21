import type { GameConfig, GameResponse, Player } from '@ld/pixel-pitch-core'
import { energyAt, waitingToClaim } from '@ld/pixel-pitch-core'

const HOUR = 60 * 60 * 1000

/**
 * How full the stadium or the arcade tray must be before the Club tab shows a count for it. A single coin is not worth
 * a red badge: it comes back a minute after collecting and sends the player looking for nothing.
 */
export const BADGE_WHEN_FULL = 0.25

export interface ReadyItem {
  id: 'stadium' | 'tray' | 'calendar' | 'freePack' | 'goals' | 'pass' | 'album' | 'packs' | 'arcade'
  /** Taken on the Club screen (the stadium card, the daily pack and album tiles). */
  club: boolean
  /** Worth a red count on its tab. */
  badge: boolean
  label: string
  /** The screen that has it. */
  to: string
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/**
 * What is ready for the player right now, most useful first: what the Club screen takes (the stadium and the arcade
 * tray, the free pack, finished album sets), then the things worth going to do (goals, the login streak and League Pass
 * rewards to claim on their screens, packs to open, arcade energy to spend). Empty means there is nothing to do but wait.
 * `now` is the server time to count at: the tab badges pass the live server clock, so piles and energy keep filling
 * between syncs instead of standing still at the last answer.
 */
export function readyItems(game: GameResponse, config: GameConfig, catalogue: readonly Player[], now = game.now): ReadyItem[] {
  const { state } = game.club
  const waiting = waitingToClaim({ state, catalogue, config, now })
  const capHours = state.idle.hasPass ? config.stadium.capHoursWithPass : config.stadium.capHours
  const trayHours = state.idle.hasPass ? config.cabinets.trayCapHoursWithPass : config.cabinets.trayCapHours
  const filled = (since: number, hours: number) => (now - since) / (hours * HOUR) >= BADGE_WHEN_FULL
  const items: ReadyItem[] = []
  if (waiting.stadiumCoins >= 1)
    items.push({ id: 'stadium', club: true, badge: filled(state.idle.stadiumCollectedAt, capHours), label: `${waiting.stadiumCoins.toLocaleString('en-GB')} ${waiting.stadiumCoins === 1 ? 'coin' : 'coins'} in the stadium`, to: '/club' })
  if (waiting.trayTokens >= 1)
    items.push({ id: 'tray', club: true, badge: filled(state.idle.trayCollectedAt, trayHours), label: `${plural(waiting.trayTokens, 'token', 'tokens')} in the arcade tray`, to: '/club' })
  if (waiting.freePack)
    items.push({ id: 'freePack', club: true, badge: true, label: config.daily.freePackCount === 1 ? 'Your free pack' : `Your ${config.daily.freePackCount} free packs`, to: '/club' })
  if (waiting.albumSets > 0)
    items.push({ id: 'album', club: true, badge: true, label: `${plural(waiting.albumSets, 'finished album team', 'finished album teams')}`, to: '/album' })
  if (waiting.calendarDay !== null)
    items.push({ id: 'calendar', club: true, badge: true, label: `Login streak: day ${waiting.calendarDay} to claim`, to: '/club' })
  if (waiting.goals > 0)
    items.push({ id: 'goals', club: false, badge: false, label: `${plural(waiting.goals, 'goal', 'goals')} to claim`, to: '/goals' })
  if (waiting.passTiers > 0)
    items.push({ id: 'pass', club: false, badge: false, label: `${plural(waiting.passTiers, 'League Pass reward', 'League Pass rewards')} to claim`, to: '/pass' })

  const packs = state.idle.shelfPacks + state.starPacks + (state.pendingPack ? 1 : 0)
  if (packs > 0)
    items.push({ id: 'packs', club: false, badge: false, label: `${plural(packs, 'pack', 'packs')} to open`, to: '/packs' })
  const energy = energyAt(state, config, now)
  if (energy > 0)
    items.push({ id: 'arcade', club: false, badge: false, label: `Arcade: ${energy} energy to spend`, to: '/arcade' })
  return items
}

/** The Club tab's count of what its screen has waiting: only things worth the trip, each with a place on that screen. */
export const clubBadgeCount = (items: readonly ReadyItem[]) => items.filter(item => item.club && item.badge).length
