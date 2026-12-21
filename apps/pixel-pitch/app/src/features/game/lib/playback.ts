import type { GameConfig, MatchMoment, ReportMoment } from '@ld/pixel-pitch-core'
import type { Beat } from './beats'
import type { ReplayMode } from '@/lib/replay-mode'
import { autoPlays } from '@/lib/replay-mode'
import { canWatch } from '../replays/available'

// How a match is told, as plain rules the screen follows: which beat is up, where it holds for a live moment, which
// moments have been revealed (and so may be watched), what the scoreboard says, and which highlight opens by itself.
// Nothing here knows what comes later in the match beyond the beat on screen, so nothing it decides gives the result
// away.

/** The telling as it stands: beats shown (the kick-off is up from the start), the clip open, the clips played. */
export interface PlaybackState {
  shown: number
  clip: string | null
  /** Moments whose highlight has been opened, by hand or by itself: never opened by itself again. */
  played: readonly string[]
}

export const startPlayback = (): PlaybackState => ({ shown: 1, clip: null, played: [] })

/**
 * With a live moment to come at `holdAt`, the number of beats before its minute: the telling waits there. Null when
 * there is none.
 */
export function holdIndexOf(beats: readonly Beat[], moments: readonly MatchMoment[], holdAt: number | null): number | null {
  if (holdAt === null)
    return null
  const at = beats.findIndex(beat => moments[beat.moment].kind !== 'kickoff' && moments[beat.moment].minute >= holdAt)
  return Math.max(1, at === -1 ? beats.length - 1 : at)
}

/** One beat on, never past a hold or the end. */
export const nextShown = (shown: number, hold: number | null, total: number) => Math.min(hold ?? total, shown + 1)

const rank = (beat: Beat) => (beat.part === 'outcome' ? 1 : 0)

/**
 * Where the telling stands once the moments change under it: a saved report arriving after it started from the
 * written commentary, or a revision (a played chance changing the score). The same moment (by id) and part stays on
 * screen; failing that, everything up to the same minute and part. Never further on than it was, so nothing new is
 * revealed by the change.
 */
export function carryShown(shown: number, before: { beats: readonly Beat[], moments: readonly MatchMoment[] }, after: { beats: readonly Beat[], moments: readonly MatchMoment[] }): number {
  const current = before.beats[Math.min(shown, before.beats.length) - 1]
  if (!current)
    return 1
  const moment = before.moments[current.moment]
  const same = after.beats.findIndex(beat => after.moments[beat.moment].id === moment.id && rank(beat) === Math.min(rank(current), after.moments[beat.moment].outcome === null ? 0 : 1))
  if (same >= 0)
    return same + 1
  const upTo = after.beats.filter((beat) => {
    const other = after.moments[beat.moment]
    return other.minute < moment.minute || (other.minute === moment.minute && rank(beat) <= rank(current) && other.kind === moment.kind)
  }).length
  return Math.max(1, Math.min(upTo, after.beats.length))
}

/**
 * The moments revealed so far that can be watched: up to the beat on screen, a chance only once its outcome is.
 * Empty while a live moment is held, once finished, or with no saved report: there is nothing to watch then.
 */
export function revealedClips(moments: readonly ReportMoment[] | null, beats: readonly Beat[], shown: number, config: GameConfig): ReportMoment[] {
  if (!moments || shown < 1 || shown > beats.length)
    return []
  const beat = beats[shown - 1]
  return moments.slice(0, beat.moment + Number(beat.part === 'outcome' || moments[beat.moment].outcome === null)).filter(moment => canWatch(moment, config))
}

/**
 * The highlight to open by itself now, if any: the moment just revealed, when the manager's replay setting wants it,
 * motion is allowed, the match is not kept to a clock, and it has not been opened before.
 */
export function autoClip(input: { mode: ReplayMode, revealed: readonly ReportMoment[], current: MatchMoment, played: readonly string[], motion: boolean, timed: boolean }): ReportMoment | null {
  const { mode, revealed, current, played, motion, timed } = input
  const latest = revealed.at(-1)
  if (!latest || !motion || timed || latest.id !== current.id || played.includes(latest.id))
    return null
  return autoPlays(mode, latest) ? latest : null
}

/** The score on the scoreboard: the result once finished, else the score after what is on screen. */
export function scoreShown(moments: readonly MatchMoment[], beat: Beat, finished: boolean, final: readonly [number, number]): readonly [number, number] {
  if (finished)
    return final
  const moment = moments[beat.moment]
  return beat.part === 'outcome' || moment.outcome === null ? moment.score : (moments[beat.moment - 1]?.score ?? [0, 0])
}
