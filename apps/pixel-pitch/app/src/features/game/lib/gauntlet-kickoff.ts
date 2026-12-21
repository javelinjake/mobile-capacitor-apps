import type { FormationId, GauntletLadderId, GauntletRun } from '@ld/pixel-pitch-core'
import { newIdempotencyKey } from '@ld/api-client'
import { gauntletMatchId } from '@ld/pixel-pitch-core'

// Kicking off a Gauntlet match so that an answer lost on the way back never starts a second one. A kick-off is for the
// match the run plays next (its id from the week and the matches played). It keeps one Idempotency-Key and the team
// first sent until the server answers, so sending it again is answered with the match that first kick-off started:
// that match is then watched, or settled with its moment, instead of being settled unseen by a new kick-off.

export interface KickOffTeam { formation: FormationId, lineup: Array<string | null> }
export interface PendingKickOff { matchId: string, key: string, team: KickOffTeam }

/** By club and ladder: one kick-off waiting at a time on each. */
const pending = new Map<string, PendingKickOff>()
const scope = (clubId: number, ladder: GauntletLadderId) => `${clubId}:${ladder}`

/** The id of the next match on a ladder this week: after the run's matches so far, or its first. */
export function nextGauntletMatchId(week: number, ladder: GauntletLadderId, run: Pick<GauntletRun, 'week' | 'played'> | null): string {
  return gauntletMatchId(week, ladder, run?.week === week ? run.played : 0)
}

/** The kick-off for `matchId`: one sent before and not answered, or a new one with `team`. */
export function kickOffFor(clubId: number, ladder: GauntletLadderId, matchId: string, team: KickOffTeam): PendingKickOff {
  const known = pending.get(scope(clubId, ladder))
  if (known?.matchId === matchId)
    return known
  const made = { matchId, key: newIdempotencyKey(), team }
  pending.set(scope(clubId, ladder), made)
  return made
}

/** The kick-off waiting on a ladder for an answer that may have been lost, if any. */
export function pendingKickOff(clubId: number, ladder: GauntletLadderId): PendingKickOff | undefined {
  return pending.get(scope(clubId, ladder))
}

/** The server has answered for `matchId` (its match, a refusal, or the match found in play): the next is a new one. */
export function kickOffAnswered(clubId: number, ladder: GauntletLadderId, matchId: string) {
  if (pending.get(scope(clubId, ladder))?.matchId === matchId)
    pending.delete(scope(clubId, ladder))
}
