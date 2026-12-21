import { z } from 'zod'

/**
 * The ladder's names. Each level holds `tiers` leagues, numbered down to 1 inside it (Park League 3, 2, 1), lowest
 * level first. The last level is open-ended: its first tier is its league, and every tier past it is another title
 * won there ("Grand League · 3× champions"). Only names: the rules (promotion targets, rivals, rewards) go by tier.
 */
export const leagueLevelSchema = z.object({
  id: z.string().min(1),
  /** "Park League". A division number follows it when the level has more than one tier. */
  name: z.string().min(1),
  /** For small spaces, with the division after it: "P" makes "P3". */
  short: z.string().min(1).max(3),
  tiers: z.number().int().positive(),
})
export type LeagueLevel = z.infer<typeof leagueLevelSchema>

export const DEFAULT_LEAGUE_LEVELS: LeagueLevel[] = [
  { id: 'park', name: 'Park League', short: 'P', tiers: 3 },
  { id: 'floodlit', name: 'Floodlit League', short: 'F', tiers: 3 },
  { id: 'stadium', name: 'Stadium League', short: 'S', tiers: 5 },
  { id: 'grand', name: 'Grand League', short: 'G', tiers: 1 },
]

export const leagueLevelsSchema = z.array(leagueLevelSchema).min(1).default(DEFAULT_LEAGUE_LEVELS)
