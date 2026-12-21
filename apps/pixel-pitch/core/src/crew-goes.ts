import type { AnyTaps } from './arcade-taps'
import type { Ticket } from './club-state'
import type { GameConfig } from './config'
import { judgeEntry } from './challenge'

// A member's one arcade go in a crew game: the Super Computer's weekly go, or a Clash arcade day's. It is recorded the
// moment it starts, so leaving it and starting again is not a second try. The club keeps the go's ticket, so a go cut
// off by a crash can be played on, but only straight away: the play must end within `goStartSeconds` (beyond its own
// length) of the ticket being issued, so nobody can watch the pattern, quit, and replay it knowing what comes. A
// finished go is checked as the daily challenge's scores are (`judgeEntry`). A held go counts 0 unless an admin clears
// `held` on the crew's record.

/** A go as the crew's record keeps it. */
export interface CrewGo {
  score: number
  max: number
  /** Started and not finished: it counts 0, and stays 0 if it is left. */
  open?: boolean
  /** Why the go does not count: `late` (it ended too long after it began), or the bot check's reason. */
  held?: string
}

/** A go the moment it starts. */
export const OPEN_GO: CrewGo = { score: 0, max: 0, open: true }

/** Whether a go counts: finished, and not held. */
export const goCounts = (go: CrewGo | null | undefined): go is CrewGo => Boolean(go) && !go!.open && !go!.held

/** What starting a go does. */
export type GoStart = 'new' | 'resume' | 'played'

/**
 * Starting a go: a new one if the member has none; the same ticket again if their go is open and its ticket is still
 * the club's (a crash); otherwise they have had it (finished, or left, which counts 0).
 */
export function goStart(go: CrewGo | null | undefined, ticket: Pick<Ticket, 'seed'> | null, seed: string): GoStart {
  if (!go)
    return 'new'
  return go.open && ticket?.seed === seed ? 'resume' : 'played'
}

/** The go as it finished: the server's replayed score, held if it ended too late or the bot check stops it. */
export function finishedGo(ticket: Ticket, play: { score: number, max: number, playMs: number }, taps: AnyTaps, now: number, config: GameConfig): CrewGo {
  const late = now - ticket.issuedAt - play.playMs > config.crews.goStartSeconds * 1000
  const held = late ? 'late' : ticket.cabinet ? judgeEntry(ticket.cabinet, play.score, taps, config) : null
  return held ? { score: play.score, max: play.max, held } : { score: play.score, max: play.max }
}
