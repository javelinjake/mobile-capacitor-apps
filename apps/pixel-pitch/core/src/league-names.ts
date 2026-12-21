import type { GameConfig } from './config'

/** Where a tier sits on the ladder, by name: "Park League 3", "P3"; and in the last level, the titles won there. */
export interface LeagueLabel {
  /** Index of the level in `league.levels`, lowest first. */
  level: number
  id: string
  /** "Park League". */
  levelName: string
  /** The league inside the level, counting down to 1 at its top. Null in a level of one league (the Grand League). */
  division: number | null
  /** Titles won in the last level: tiers past its first. 0 anywhere else. */
  titles: number
  /** "Park League 3", or "Grand League". */
  name: string
  /** "P3", or "G". */
  short: string
  /** The last level, the top of the ladder. */
  last: boolean
}

/** The first tier of each level, lowest first. */
export function levelStarts(config: Pick<GameConfig, 'league'>): number[] {
  let next = 1
  return config.league.levels.map((level) => {
    const start = next
    next += level.tiers
    return start
  })
}

/** Names a tier: Park League 3 for tier 1 up to the Grand League, where every tier past its first is a title won. */
export function leagueLabel(tier: number, config: Pick<GameConfig, 'league'>): LeagueLabel {
  const { levels } = config.league
  const starts = levelStarts(config)
  const at = Math.max(1, Math.floor(tier))
  let index = levels.length - 1
  while (index > 0 && at < starts[index])
    index--
  const level = levels[index]
  const last = index === levels.length - 1
  const step = at - starts[index]
  const titles = last ? Math.max(0, step - level.tiers + 1) : 0
  const division = level.tiers > 1 ? level.tiers - Math.min(step, level.tiers - 1) : null
  return {
    level: index,
    id: level.id,
    levelName: level.name,
    division,
    titles,
    name: division === null ? level.name : `${level.name} ${division}`,
    short: division === null ? level.short : `${level.short}${division}`,
    last,
  }
}

export const leagueName = (tier: number, config: Pick<GameConfig, 'league'>) => leagueLabel(tier, config).name

/** Titles won in the top league: the stars on a club's crest. */
export const grandTitles = (tier: number, config: Pick<GameConfig, 'league'>) => leagueLabel(tier, config).titles

/** The first tier of the top league. */
export function topLeagueTier(config: Pick<GameConfig, 'league'>): number {
  return levelStarts(config).at(-1)!
}
