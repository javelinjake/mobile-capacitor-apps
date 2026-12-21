import type { AnyTaps, GameResponse, GauntletFinish, GauntletLadderId, GauntletMatch, LineupSnapshot } from '@ld/pixel-pitch-core'
import { ScreenDialog } from '@ld/mobile-ui'
import { chanceScored, commentarySeed, commentate, gauntletEvents, gauntletMomentAt, gauntletMomentConfig, gauntletOpponent, reportable, scorePlay, tieFixture } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { beatsOf, totalMs } from '../../lib/beats'
import { kitOf } from '../../lib/club'
import { LADDER_NAME } from '../../lib/gauntlet'
import { useServerNow } from '../../lib/server-clock'
import { useGauntletFinish } from '../../lib/use-gauntlet-finish'
import { useGameConfig } from '../../queries/use-game'
import { Countdown } from '../Countdown'
import { MatchTextReplay } from '../MatchTextReplay'
import { Crest } from '../sprites'
import { GauntletMoment } from './GauntletMoment'

/** How long after a match's time is up its report is closed anyway (reduced motion, or the phone was put away). */
const GRACE_MS = 15_000

/**
 * One Gauntlet match as it plays: the report told over the match's own length (`gauntlet.matchSeconds`), and its
 * moment offered at its minute on the server's clock (`gauntletMomentAt`), wherever the report is: a player stepping
 * through it by hand (reduced motion) still gets the chance, and the report stops there too when it gets there first.
 * Finished on the server once its time is up, with the moment's taps, but never while the moment is still being
 * decided or played. The finish names this match and the week it kicked off in, and is sent until it is settled
 * (`useGauntletFinish`). The result is the server's; a scored moment is shown as a goal straight away (the app replays
 * the taps as the server will). No skip, and no tapping through: the report keeps to the match's clock, and says when
 * full time is. Read by hand (reduced motion), it can reach the end first: then it says when the result comes.
 */
export function GauntletMatchView({ game, ladder, match, ours, onFinished, onRefused }: {
  game: GameResponse
  ladder: GauntletLadderId
  match: GauntletMatch
  ours: LineupSnapshot
  onFinished: (finish: GauntletFinish, moment: string) => void
  /** The server refused the finish and the saved run does not have this match settled: back to the ladder. */
  onRefused: () => void
}) {
  const config = useGameConfig()
  const toast = useToast()
  const now = useServerNow(game)
  const { week } = match
  // The moment: undefined until it is decided, then its taps or null (let go, or not answered in time).
  const [taps, setTaps] = useState<AnyTaps | null | undefined>(undefined)
  const [holding, setHolding] = useState(false)
  const [replayDone, setReplayDone] = useState(false)
  const finishing = useRef(false)
  const { finish, retrying } = useGauntletFinish(ladder, game.club.id)

  // A taken moment, replayed here as the server will: scored, it is a goal at its minute.
  const scored = useMemo(() => {
    if (!taps)
      return false
    try {
      return chanceScored(match.moment.kind, scorePlay(match.moment.cabinet, match.moment.seed, taps, gauntletMomentConfig(match.moment, config)).score, config)
    }
    catch {
      return false
    }
  }, [taps, match.moment, config])

  const fixture = useMemo(() => {
    const opponent = gauntletOpponent(week, ladder, match.rung, config)
    const events = gauntletEvents(match, scored)
    const goalsFor = match.goalsFor + (scored ? 1 : 0)
    const result = goalsFor > match.goalsAgainst ? 'win' : goalsFor === match.goalsAgainst ? 'draw' : 'loss'
    return tieFixture({
      key: `gauntlet:${match.seed}`,
      ours,
      opponent: { name: match.opponent.name, rating: match.opponent.rating, formation: match.opponent.formation, names: opponent.lineup.names },
      outcome: { goalsFor, goalsAgainst: match.goalsAgainst, result, expectedFor: 0, expectedAgainst: 0, events },
      tier: game.club.state.league.tier,
      at: match.kickoffAt,
    })
  }, [week, ladder, match, ours, scored, config, game.club.state.league.tier])

  // The report spread over the match's length: its beats, told faster or slower to fit.
  const speed = useMemo(() => {
    const beats = beatsOf(commentate({ clubName: game.club.name, fixture: reportable(fixture), config, seed: commentarySeed(fixture) }))
    const told = totalMs(beats.slice(0, -1))
    return Math.max(0.25, told / (config.gauntlet.matchSeconds * 1000))
  }, [fixture, game.club.name, config])

  const overdue = now >= match.endsAt + GRACE_MS
  const ended = replayDone || overdue
  // The moment comes at its time whatever the report shows, until the report is closed for good. Once offered it is
  // the player's until they decide or finish playing it, even past full time.
  const due = taps === undefined && !overdue && now >= gauntletMomentAt(match, config)
  if (due && !holding)
    setHolding(true)
  const deciding = (holding || due) && taps === undefined
  const onHold = useCallback(() => setHolding(true), [])
  const onEnd = useCallback(() => setReplayDone(true), [])
  const momentDone = useCallback((played: AnyTaps | null) => {
    setTaps(played)
    setHolding(false)
  }, [])

  // Finished once the report has ended and the match's time is up on the server's clock, with the moment as decided
  // (not decided by then is a miss). Sent until it is settled; a refusal is shown and the ladder is read again.
  useEffect(() => {
    if (!ended || now < match.endsAt || deciding || finishing.current)
      return
    finishing.current = true
    const sent = taps ?? null
    const moment = sent === null ? (taps === null ? 'let-go' : 'not-reached') : 'taken'
    void finish(match, sent).then((outcome) => {
      if (outcome.kind === 'finished') {
        const said = outcome.finish.scored ? 'scored' : moment
        telemetry.track('gauntlet_match_finished', { ladder, rung: outcome.finish.rung, result: outcome.finish.result, moment: said })
        onFinished(outcome.finish, said)
      }
      else if (outcome.kind === 'refused') {
        toast.push(formatError(outcome.error), 'error')
        onRefused()
      }
    })
  }, [ended, now, match, deciding, taps, finish, ladder, onFinished, onRefused, toast])

  // The result follows the finish: this view is replaced by it, so until then it is being checked. A report read to the
  // end by hand before the match's time is up says when the final whistle is.
  const early = now < match.endsAt
  const status = early
    ? (
        <>
          {'The final whistle is in '}
          <Countdown to={match.endsAt} now={now} />
          . Your result comes then; you can leave this screen and come back.
        </>
      )
    : retrying ? 'Full time. Cannot reach the server: trying again…' : 'Full time. Checking the result…'
  const hint = (
    <>
      {'Played in real time. Full time in '}
      <Countdown to={match.endsAt} now={now} />
    </>
  )

  return (
    <div className="flex flex-col gap-3">
      <MatchTextReplay
        key={match.id}
        fixture={fixture}
        clubName={game.club.name}
        crest={<Crest crest={game.club.crest} kit={kitOf(game)} scale={2} />}
        label={`${LADDER_NAME[ladder]} · rung ${match.rung}`}
        ended={ended}
        onEnd={onEnd}
        speed={speed}
        holdAt={taps === undefined && !overdue ? match.moment.minute : null}
        onHold={onHold}
        skippable={false}
        hint={hint}
        result={<span className="text-sm text-muted" role="status">{status}</span>}
      />
      <ScreenDialog open={deciding} title="Gauntlet moment">
        <GauntletMoment moment={match.moment} clubName={game.club.name} onDone={momentDone} />
      </ScreenDialog>
    </div>
  )
}
