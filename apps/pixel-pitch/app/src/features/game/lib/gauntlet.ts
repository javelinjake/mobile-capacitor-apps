import type { FlowContext, FormationId, GauntletLadderId, GauntletOpponent, GauntletPick } from '@ld/pixel-pitch-core'
import { gauntletBest, gauntletOdds } from '@ld/pixel-pitch-core'

export const LADDER_NAME: Record<GauntletLadderId, string> = { mixed: 'Mixed', nations: 'Nations', clubs: 'Clubs' }
export const LADDER_RULE: Record<GauntletLadderId, string> = {
  mixed: 'Any five.',
  nations: 'All five from the same nation.',
  clubs: 'All five from one album team.',
}

/** The Gauntlet's home and each ladder's page. */
export const GAUNTLET_PAGE = '/gauntlet'
export const ladderPage = (ladder: GauntletLadderId) => `${GAUNTLET_PAGE}/${ladder}`

const KEY = 'pp-gauntlet-team'
interface Team { formation: FormationId, lineup: Array<string | null> }

function read(): Partial<Record<GauntletLadderId, Team>> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return value && typeof value === 'object' ? value as Partial<Record<GauntletLadderId, Team>> : {}
  }
  catch {
    return {}
  }
}

/**
 * Remembers the team last played on a ladder, so the next match kicks off with it when nothing is tapped. Kept on
 * this device only: the server checks every line-up it is sent, so a stale one is simply not used.
 */
export function saveLadderTeam(ladder: GauntletLadderId, team: Team) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [ladder]: team }))
  }
  catch {
    // Storage full or blocked: the best team is picked next time instead.
  }
}

type Ctx = Pick<FlowContext, 'state' | 'cards' | 'players' | 'config'>

/** The team a ladder plays next: the one last played if it may still play, otherwise the best legal five. */
export function ladderTeam(ctx: Ctx, ladder: GauntletLadderId, week: number, opponent: GauntletOpponent): GauntletPick | null {
  const saved = read()[ladder]
  if (saved) {
    try {
      return { ...saved, ...gauntletOdds(ctx, ladder, week, opponent, saved.formation, saved.lineup) }
    }
    catch {
      // Sold, or no longer inside the rule: fall through to the best team.
    }
  }
  return gauntletBest(ctx, ladder, week, opponent)
}

/** A team's odds as the window shows them, or null when it may not play the ladder. */
export function teamOdds(ctx: Ctx, ladder: GauntletLadderId, week: number, opponent: GauntletOpponent, team: Team): GauntletPick | null {
  try {
    return { ...team, ...gauntletOdds(ctx, ladder, week, opponent, team.formation, team.lineup) }
  }
  catch {
    return null
  }
}
