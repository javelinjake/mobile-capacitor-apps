import type { FixtureResult, MatchMoment, ReportMoment } from '@ld/pixel-pitch-core'
import type { Beat } from './beats'
import type { PlaybackState } from './playback'
import type { ReplayMode } from '@/lib/replay-mode'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { play } from '@/lib/sound/sound'
import { telemetry } from '@/lib/telemetry/telemetry'
import { useGameConfig } from '../queries/use-game'
import { beatsOf } from './beats'
import { autoClip, carryShown, holdIndexOf, nextShown, revealedClips, scoreShown, startPlayback } from './playback'

export interface PlaybackInput {
  /** The match told: a new fixture starts the telling again. */
  fixture: FixtureResult
  moments: readonly MatchMoment[]
  /** The saved report's moments, the only ones with highlights; null until it is there. */
  clips: readonly ReportMoment[] | null
  ended: boolean
  onEnd: () => void
  speed: number
  holdAt: number | null
  jump: boolean
  onHold?: () => void
  /** Kept to a clock (the Gauntlet): nothing opens by itself, so nothing holds a timed decision up. */
  timed: boolean
  mode: ReplayMode
  /** The phone asks for reduced motion: Next steps through, nothing moves or opens by itself. */
  manual: boolean
  /** Reduced motion or the game's own reduced effects: no highlight opens by itself. */
  reduced: boolean
}

/**
 * The telling of a match: which beat is up, the hold for a live moment, the end, the highlight open, and the sounds.
 * The beats move on by themselves at the match's pace (unless `manual`), stop at a hold, and stop while a highlight
 * is open. A saved report arriving, or a revision, keeps the telling where it was (`carryShown`). Another fixture
 * starts it again, with nothing carried over: no clip, no sound, no position.
 */
export function useMatchPlayback(input: PlaybackInput) {
  const { fixture, moments, clips, ended, onEnd, speed, holdAt, jump, onHold, timed, mode, manual, reduced } = input
  const config = useGameConfig()
  const key = `${fixture.no}:${fixture.kickoffAt}`
  const beats = useMemo(() => beatsOf(moments), [moments])
  const [state, setState] = useState<PlaybackState & { key: string, beats: readonly Beat[], moments: readonly MatchMoment[] }>(() => ({ ...startPlayback(), key, beats, moments }))

  // Another fixture: start again. The same fixture with new moments (the report came, or was revised): carry on from
  // the same moment. Both while rendering, so no frame shows the old position against the new moments.
  let current = state
  if (state.key !== key) {
    current = { ...startPlayback(), key, beats, moments }
    setState(current)
  }
  else if (state.moments !== moments) {
    const shown = carryShown(state.shown, state, { beats, moments })
    const clip = state.clip && clips?.some(moment => moment.id === state.clip) ? state.clip : null
    current = { ...state, shown, clip, beats, moments }
    setState(current)
  }

  const hold = useMemo(() => holdIndexOf(beats, moments, holdAt), [beats, moments, holdAt])
  const shown = jump && hold !== null ? Math.max(current.shown, hold) : current.shown
  const holding = hold !== null && shown >= hold
  const finished = ended || shown >= beats.length
  const beat = beats[(finished ? beats.length : shown) - 1]
  const moment = moments[beat.moment]
  const replays = config.matchday.switches.replays && mode !== 'off'
  const available = Boolean(clips && replays && !ended && !jump && !holding && shown < beats.length)
  const revealed = useMemo(() => (available ? revealedClips(clips, beats, shown, config) : []), [available, clips, beats, shown, config])
  const clip = available && current.clip ? (clips?.find(entry => entry.id === current.clip) ?? null) : null

  const open = useCallback((id: string, from: 'automatic' | 'commentary') => {
    telemetry.track('highlight_played', { from })
    setState(now => ({ ...now, clip: id, played: now.played.includes(id) ? now.played : [...now.played, id] }))
  }, [])
  const close = () => setState(now => ({ ...now, clip: null }))

  // A highlight the setting wants, as its moment is revealed: once, never while held, skipped or finished.
  const wanted = available && !clip ? autoClip({ mode, revealed, current: moment, played: current.played, motion: !manual && !reduced, timed })?.id ?? null : null
  useEffect(() => {
    if (wanted)
      open(wanted, 'automatic')
  }, [wanted, open])

  useEffect(() => {
    if (holding)
      onHold?.()
  }, [holding, onHold])

  // Moves on by itself, unless ended, held, finished, watching a highlight, or stepped by hand.
  useEffect(() => {
    if (ended || clip || manual || holding || shown >= beats.length)
      return
    const timer = setTimeout(() => setState(now => ({ ...now, shown: Math.min(beats.length, now.shown + 1) })), beats[shown - 1].ms / speed)
    return () => clearTimeout(timer)
  }, [ended, clip, manual, holding, shown, beats, speed])

  useEffect(() => {
    if (shown >= beats.length && !ended)
      onEnd()
  }, [shown, beats.length, ended, onEnd])

  // The sounds as it is told: the whistles, our goals and the result. None for a match already seen or skipped, none
  // twice, and none left over from another fixture.
  const told = useRef({ key, done: ended })
  if (told.current.key !== key)
    told.current = { key, done: ended }
  if (ended)
    told.current.done = true
  // One beat, whatever list it is in: a report arriving with the same moments says nothing again.
  const said = `${key}:${moment.id}:${beat.part}`
  const cue = useRef({ moment, part: beat.part, result: fixture.result })
  cue.current = { moment, part: beat.part, result: fixture.result }
  useEffect(() => {
    if (told.current.done)
      return
    const { moment, part, result } = cue.current
    if (moment.kind === 'kickoff') {
      play('whistle_kickoff', 0.7)
    }
    else if (moment.kind === 'goal' && part === 'outcome' && moment.side === 'for') {
      play('goal')
    }
    else if (moment.kind === 'fulltime') {
      told.current.done = true
      play('whistle_fulltime', 0.8)
      const timer = setTimeout(() => play(result === 'win' ? 'win' : result === 'draw' ? 'draw' : 'loss', 0.7), 900)
      return () => clearTimeout(timer)
    }
  }, [said])

  return {
    beats,
    beat,
    moment,
    shown,
    holding,
    finished,
    score: scoreShown(moments, beat, finished, [fixture.goalsFor, fixture.goalsAgainst]),
    next: () => setState(now => ({ ...now, shown: nextShown(shown, hold, beats.length) })),
    available,
    latest: revealed.at(-1) ?? null,
    clip,
    watch: (id: string) => open(id, 'commentary'),
    close,
  }
}
