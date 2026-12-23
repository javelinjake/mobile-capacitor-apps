import type { GameConfig, GameResponse, GauntletView, Player } from '@ld/pixel-pitch-core'
import type { CupTies } from './cup-ties'
import { academyReady, buildingOf, gauntletOpen, gauntletTheme, gauntletWeek } from '@ld/pixel-pitch-core'
import { ALL_COMERS_PAGE } from './cup-watch'
import { GAUNTLET_PAGE, LADDER_NAME, ladderPage } from './gauntlet'
import { readyItems } from './ready-now'

export interface ReadyLine {
  /** Stays the same while the line is waiting, so the session's progress can tell when it is done. */
  key: string
  label: string
  to: string
  /** Always listed while it is open (the Gauntlet): not a job to tick off. */
  standing?: boolean
}

export interface ReadyListInput {
  game: GameResponse
  config: GameConfig
  catalogue: readonly Player[]
  now: number
  cups: CupTies | null
  /** The last match, when it has not been watched yet. */
  toWatch: number | null
  /** The Gauntlet's week, from its cache: the list does without it until it has loaded, and once its week is over. */
  gauntlet: GauntletView | undefined
}

/** Taken on the club screen itself, by the cards around the list (the stadium, the arcade tray, the free pack, the streak). */
const ON_THE_CLUB_SCREEN = new Set(['stadium', 'tray', 'freePack', 'calendar'])

/**
 * The club screen's "Ready now" list: what can be done this second, each one tap from its screen. Anything with a
 * countdown belongs to "Coming up" instead, and a cup tie moves from there to here once it can be played, so nothing is
 * listed twice. Built on `readyItems` (the tab badges' source) plus the match to watch, cup ties, the grounds and the
 * Gauntlet's cached week.
 */
export function readyList({ game, config, catalogue, now, cups, toWatch, gauntlet }: ReadyListInput): ReadyLine[] {
  const { state } = game.club
  const lines: ReadyLine[] = []

  if (toWatch !== null)
    lines.push({ key: `watch:${toWatch}`, label: toWatch >= 0 ? `Match ${toWatch + 1} to watch` : 'A match to watch', to: `/match/${toWatch}` })
  if (cups?.level?.ready)
    lines.push({ key: 'cup', label: cups.level.left > 1 ? `${cups.level.left} cup ties to play` : 'Cup tie to play', to: '/league?tab=cups' })
  if (cups?.allComers?.ready)
    lines.push({ key: 'all-comers', label: cups.allComers.left > 1 ? `${cups.allComers.left} All-Comers ties to play` : 'All-Comers tie to play', to: ALL_COMERS_PAGE })

  const build = state.grounds.build
  if (build && build.readyAt <= now) {
    const name = build.kind === 'ground' ? buildingOf(build.id, config)?.name : config.stadium.stands.find(stand => stand.id === build.id)?.name
    lines.push({ key: `build:${build.id}:${build.level}`, label: `${name ?? 'Building'} done`, to: build.kind === 'ground' ? '/stadium?tab=grounds' : '/stadium' })
  }
  const trained = state.grounds.training.filter(session => session.readyAt <= now).length
  if (trained > 0)
    lines.push({ key: 'training', label: trained === 1 ? 'Training session done' : `${trained} training sessions done`, to: '/stadium?tab=grounds' })
  if (academyReady(state, config, now))
    lines.push({ key: `academy:${state.grounds.academy.picks}`, label: 'Academy intake ready', to: '/academy' })

  for (const item of readyItems(game, config, catalogue, now)) {
    if (!ON_THE_CLUB_SCREEN.has(item.id))
      lines.push({ key: item.id, label: item.label, to: item.to })
  }

  if (gauntletOpen(state.league.tier, config)) {
    // The week is the server clock's: a cached copy from last week says nothing about this one.
    const week = gauntletWeek(now, config)
    const view = gauntlet?.week === week ? gauntlet : undefined
    const furthest = (view?.ladders ?? [])
      .flatMap(entry => (entry.run && entry.run.week === week ? [{ ladder: entry.ladder, rung: entry.run.rung }] : []))
      .sort((a, b) => b.rung - a.rung)[0]
    lines.push(furthest
      ? { key: 'gauntlet', label: `Gauntlet: rung ${furthest.rung} on ${LADDER_NAME[furthest.ladder]}`, to: ladderPage(furthest.ladder), standing: true }
      : { key: 'gauntlet', label: `New Gauntlet week: ${(view?.theme ?? gauntletTheme(week, config)).name}`, to: GAUNTLET_PAGE, standing: true })
  }
  return lines
}

/** A visit ends after this long with the list not shown: coming back after it starts a new count. */
const VISIT_GAP = 30 * 60_000

/**
 * The jobs seen this visit, for the list's progress bar: one club's, since the club screen last came back after a gap.
 * Kept in memory only. `done` is held while something the list reads is still loading, so a job that has not loaded
 * yet is not counted as done.
 */
let visit: { club: string, lastAt: number, seen: Set<string>, done: number } | null = null

/**
 * Notes the jobs listed now, and says how many of those seen this visit are done. A different club (another account)
 * or a return after `VISIT_GAP` starts a new visit. `now` is the server clock, as the list uses. While `loading`, new
 * jobs are noted but none counts as done.
 */
export function sessionProgress(lines: readonly ReadyLine[], { club, now, loading = false }: { club: string | number, now: number, loading?: boolean }): { done: number, total: number } {
  const id = String(club)
  if (!visit || visit.club !== id || now - visit.lastAt > VISIT_GAP)
    visit = { club: id, lastAt: now, seen: new Set(), done: 0 }
  visit.lastAt = now
  const jobs = lines.filter(line => !line.standing).map(line => line.key)
  for (const key of jobs)
    visit.seen.add(key)
  if (!loading) {
    const waiting = new Set(jobs)
    visit.done = [...visit.seen].filter(key => !waiting.has(key)).length
  }
  return { done: visit.done, total: visit.seen.size }
}

/** For tests: a new visit. */
export function resetSessionProgress() {
  visit = null
}
