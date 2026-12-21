import type { AnyTaps, GameResponse, GauntletFinish, GauntletMatch, GauntletRun } from '@ld/pixel-pitch-core'
import { isApiError, newIdempotencyKey } from '@ld/api-client'
import { refusalCode } from './refused'

// Finishing a Gauntlet match so that it is settled once and shown once, whatever the connection does. Each match has
// one finish: one Idempotency-Key and one body (the moment's taps as first decided), kept until settlement, so a
// retry after a lost answer, or the ladder screen opened again, is answered with the first result. A finish that may
// not have arrived is tried again after a pause; one the server refused is not, and the saved run says whether the
// match was settled after all (another device, a kick-off, an earlier send whose answer was lost).

/** A match's one finish: the key every send of it uses, and the taps first decided. */
interface Pending { key: string, taps: AnyTaps | null }
const pending = new Map<string, Pending>()

/** The finish for a match, made the first time it is asked for until settled. */
export function finishFor(matchId: string, taps: AnyTaps | null): Pending {
  const known = pending.get(matchId)
  if (known)
    return known
  const made = { key: newIdempotencyKey(), taps }
  pending.set(matchId, made)
  return made
}

/** Pauses between tries: a second, then longer, up to fifteen seconds while the screen is open. */
export const FINISH_RETRY_MS = [1000, 2000, 4000, 8000, 15_000] as const

/**
 * Whether a failed finish may still have been fine to send again: no answer (offline, a dropped connection), the
 * server failing or busy (5xx, 408, 429), the same key still being worked on (409), or the server's clock not yet at
 * full time (`too-fast`). Anything else is the server refusing it, and sending it again would be refused again.
 */
export function finishMayRetry(error: unknown): boolean {
  if (error instanceof TypeError)
    return true
  if (isApiError(error))
    return error.status >= 500 || [408, 409, 429].includes(error.status) || refusalCode(error) === 'too-fast'
  return false
}

/** The saved result of a match, from its run (`last`), as a finish: null when the run has not settled that match. */
export function savedFinish(run: GauntletRun | null | undefined, matchId: string): GauntletFinish | null {
  if (!run?.last || run.last.matchId !== matchId)
    return null
  return { ...run.last, run }
}

export type FinishOutcome
  /** Settled: the server's answer (`response`), or the saved result read back from the run (`response` null). */
  = | { kind: 'finished', finish: GauntletFinish, response: (GameResponse & GauntletFinish) | null }
    /** The server refused it, and the run does not have it settled. */
    | { kind: 'refused', error: unknown }
    /** The screen went before it was settled. */
    | { kind: 'stopped' }

export interface FinishDeps {
  clubId: number
  send: (key: string, taps: AnyTaps | null) => Promise<GameResponse & GauntletFinish>
  /** The match's run as saved now, or null when it cannot be read. */
  read: () => Promise<GauntletRun | null>
  wait: (ms: number) => Promise<void>
  /** False once the screen has gone: stop trying. */
  active: () => boolean
  /** Told before each pause, with the try that failed (1 for the first). */
  onRetry?: (attempt: number, error: unknown) => void
}

async function readSaved(deps: FinishDeps, matchId: string) {
  try {
    return savedFinish(await deps.read(), matchId)
  }
  catch {
    return null
  }
}

/**
 * Finishes `match` with `taps` (the moment's play, or null), for as long as the screen is open: sent with the match's
 * one key, sent again after a pause when there was no answer, and read back from the saved run when the server
 * refuses it or keeps failing. Never sends a second, different finish for the same match.
 */
export async function finishReliably(match: Pick<GauntletMatch, 'id'>, taps: AnyTaps | null, deps: FinishDeps): Promise<FinishOutcome> {
  const scope = `${deps.clubId}:${match.id}`
  const finish = finishFor(scope, taps)
  const outcome = await sendFinish(match.id, finish, deps)
  if (outcome.kind !== 'stopped' && pending.get(scope) === finish)
    pending.delete(scope)
  return outcome
}

async function sendFinish(matchId: string, finish: Pending, deps: FinishDeps): Promise<FinishOutcome> {
  for (let attempt = 0; ; attempt++) {
    if (!deps.active())
      return { kind: 'stopped' }
    try {
      const response = await deps.send(finish.key, finish.taps)
      return { kind: 'finished', finish: response, response }
    }
    catch (error) {
      if (!finishMayRetry(error)) {
        const saved = await readSaved(deps, matchId)
        return saved ? { kind: 'finished', finish: saved, response: null } : { kind: 'refused', error }
      }
      // A few tries in, the run may show it settled already (the key was lost with a reload): show that instead.
      if (attempt >= 2) {
        const saved = await readSaved(deps, matchId)
        if (saved)
          return { kind: 'finished', finish: saved, response: null }
      }
      deps.onRetry?.(attempt + 1, error)
      await deps.wait(FINISH_RETRY_MS[Math.min(attempt, FINISH_RETRY_MS.length - 1)])
    }
  }
}
