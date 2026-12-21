import type { GameResponse, MatchReport, Ticket } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { randomUUID } from 'node:crypto'
import { DEFAULT_CONFIG, perfectTaps, playConfig, runKeepy } from '@ld/pixel-pitch-core'

export const HOUR = 60 * 60 * 1000
export const DAY = 24 * HOUR
export const newClub = { name: 'Harbour Town', crest: 3, kitPrimary: '#e2483d', kitSecondary: '#f4f4f4' }

/** Calls a game action as `session`. `at` is the server's clock for the call (time travel is on in the tests). */
export function act(session: Session, path: string, body: unknown = {}, options: { key?: string, at?: number } = {}) {
  return session.post(`/api/game/${path}`, body, {
    headers: {
      'idempotency-key': options.key ?? randomUUID(),
      ...(options.at === undefined ? {} : { 'x-debug-now': String(options.at) }),
    },
  })
}

/**
 * Signs or sells the pack waiting for `session`, as the app does: the choices go with that pack's number and players,
 * read from the server first.
 */
export async function decideShown(session: Session, decisions: unknown, options: { key?: string, at?: number } = {}) {
  const pending = ((await act(session, 'sync', {}, { at: options.at })).json as GameResponse | undefined)?.club?.state.pendingPack
  return act(session, 'packs/decide', { packNo: pending?.no ?? 0, playerIds: pending?.playerIds ?? [], decisions }, options)
}

/** Founds a club for a signed-in session at `at`, and returns what the server answered. */
export async function found(session: Session, at: number, name = newClub.name): Promise<GameResponse> {
  const response = await act(session, 'club', { ...newClub, name }, { at })
  if (response.status !== 201)
    throw new Error(`Could not found a club: ${response.status} ${JSON.stringify(response.json)}`)
  return response.json
}

// ---- A player who plays the arcade perfectly, so a test can finish a play the way a real one would. ----

const config = DEFAULT_CONFIG

/** The tuning a ticket's play runs at: the games are quicker in each league. */
export const tuned = (ticket: Pick<Ticket, 'kind' | 'tier'>) => playConfig(config, ticket)

/** The millisecond in each Free Kick round at which the marker is nearest the target. */
export const perfectKickTaps = (ticket: Ticket) => perfectTaps('kick', ticket.seed, tuned(ticket))

/** The millisecond in each penalty at which a shot goes in the corner, so a perfect shootout can be played. */
export const perfectPenaltyTaps = (ticket: Ticket) => perfectTaps('pens', ticket.seed, tuned(ticket))

/** Taps on the ball a step after it comes within reach (each with where it landed), and how many steps the play lasts. */
export function perfectKeepyTaps(ticket: Ticket) {
  const taps = perfectTaps('keepy', ticket.seed, tuned(ticket))
  return { taps, steps: runKeepy(ticket.seed, taps, tuned(ticket)).steps }
}

/** A club's saved report of one match, straight from the database, or null when none is kept. */
export async function savedReport(payload: Payload, session: Session, reportId: string): Promise<MatchReport | null> {
  const found = await payload.find({ collection: 'match-reports', where: { and: [{ owner: { equals: session.user!.id } }, { reportId: { equals: reportId } }] }, limit: 1, depth: 0, overrideAccess: true })
  return (found.docs[0]?.report as unknown as MatchReport | undefined) ?? null
}
