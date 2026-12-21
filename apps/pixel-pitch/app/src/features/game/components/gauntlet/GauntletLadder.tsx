import type { FormationId, GameResponse, GauntletFinish, GauntletLadderId, GauntletMatch, LineupSnapshot, Reward } from '@ld/pixel-pitch-core'
import { useKeepAwake } from '@ld/native/react'
import { FORMATIONS, gauntletBest, gauntletLadderStatus, gauntletOpponent, gauntletPlaying, gauntletReward, gauntletSide, gauntletStartRung, gauntletStuck, leagueName, scoreLineup } from '@ld/pixel-pitch-core'
import { LoadingState, useToast } from '@ld/ui'
import { formatNumber, formatPercent, formatSignedDiff } from '@ld/utils/number/format-number'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf, squadCards } from '../../lib/club'
import { GAUNTLET_PAGE, LADDER_NAME, LADDER_RULE, ladderPage, ladderTeam, saveLadderTeam, teamOdds } from '../../lib/gauntlet'
import { finishMayRetry } from '../../lib/gauntlet-finish'
import { kickOffAnswered, kickOffFor, nextGauntletMatchId, pendingKickOff } from '../../lib/gauntlet-kickoff'
import { useGauntletFinish } from '../../lib/use-gauntlet-finish'
import { useGauntletView } from '../../lib/use-gauntlet-view'
import { useGameAction } from '../../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { ResultReplay } from '../full-time/ResultReplay'
import { RewardText } from '../RewardText'
import { LineupPitch } from '../squad/LineupPitch'
import { GauntletBoard } from './GauntletBoard'
import { GauntletMatchView } from './GauntletMatchView'
import { GauntletStuck } from './GauntletStuck'
import { GauntletTeamSheet } from './GauntletTeamSheet'

interface Team { formation: FormationId, lineup: Array<string | null> }

/** Where the ladder is: not playing, the between-games window, a match, its result, or stuck. */
type Phase
  = | { kind: 'ready' }
    | { kind: 'window', left: number }
    | { kind: 'match', match: GauntletMatch, ours: LineupSnapshot }
    | { kind: 'result', finish: GauntletFinish, moment: string, left: number }
    | { kind: 'stuck', rung: number }

/** Seconds the result stays up before the next window, while auto-play is on. */
const RESULT_SECONDS = 4

/**
 * One Gauntlet ladder, played on auto: a short window to change the team (it kicks off by itself with the same team),
 * the match told over its length with its one moment to take, the result, and on to the next. Auto-play stops after a
 * few matches in a row without a win (the stuck screen says what would help), on Stop, or when the app is put away:
 * the window is cancelled then, nothing kicks off while the page is hidden, and coming back needs a tap to start
 * again. One ladder plays at a time: with a match on another, this one offers to go back to it. A match in play (from
 * this page, another device, or before the page was opened) is watched, or settled once its time is up. Rewards and
 * results are the server's. The screen stays awake while it plays.
 */
export function GauntletLadder({ game, ladder }: { game: GameResponse, ladder: GauntletLadderId }) {
  const config = useGameConfig()
  const toast = useToast()
  const { lookup } = useCatalogue()
  const gauntlet = useGauntletView(game)
  const { now, refresh } = gauntlet
  const [phase, setPhase] = useState<Phase>({ kind: 'ready' })
  const [auto, setAuto] = useState(false)
  // Matches without a win since auto-play was (re)started: three and it stops.
  const [winless, setWinless] = useState(0)
  const [team, setTeam] = useState<Team | null>(null)
  const [editing, setEditing] = useState(false)
  const kick = useGameAction((input: { team: Team, key: string }) => gameApi.kickOffGauntlet(ladder, input.team.formation, input.team.lineup, input.key))
  // A kick-off sent whose answer did not arrive: the next one sends it again, and a match found in play is that one.
  const [unconfirmed, setUnconfirmed] = useState(false)
  const { finish } = useGauntletFinish(ladder, game.club.id)
  useKeepAwake(auto)
  // A match or its result stays on screen through the week's turn; anything else waits for the new week.
  const data = phase.kind === 'match' || phase.kind === 'result' ? gauntlet.view : gauntlet.current

  const { state } = game.club
  const ctx = useMemo(() => ({ state, cards: game.cards, players: lookup, config }), [state, game.cards, lookup, config])
  const squad = useMemo(() => squadCards(game, lookup, config), [game, lookup, config])
  const byId = useMemo(() => new Map(squad.map(entry => [entry.card.id, entry])), [squad])
  const ladderView = data?.ladders.find(entry => entry.ladder === ladder) ?? null
  const week = data?.week ?? 0
  const run = ladderView?.run ?? null
  const rung = run?.rung ?? gauntletStartRung(ladderView?.lastWeekBest ?? 0, config)
  const opponent = useMemo(() => gauntletOpponent(week, ladder, rung, config), [week, ladder, rung, config])
  const fallback = useMemo(() => (data ? ladderTeam(ctx, ladder, week, opponent) : null), [data, ctx, ladder, week, opponent])
  const current: Team | null = useMemo(() => team ?? (fallback ? { formation: fallback.formation, lineup: fallback.lineup } : null), [team, fallback])
  const pick = current ? teamOdds(ctx, ladder, week, opponent, current) : null
  const status = gauntletLadderStatus(ladder, ctx)
  // The pitch's numbers with the Gauntlet's own boost (Tactics Room, theme) in them.
  const side = useMemo(() => {
    if (!current)
      return null
    try {
      const { snapshot, boost } = gauntletSide(ctx, ladder, week, current.formation, current.lineup)
      return { score: scoreLineup(snapshot.formation, snapshot.players, config, snapshot.bonus), boost }
    }
    catch {
      return null
    }
  }, [current, ctx, ladder, week, config])
  const score = side?.score ?? null

  useEffect(() => {
    telemetry.track('gauntlet_opened', { ladder })
  }, [ladder])

  // The matches this page has taken in hand (kicked off, watched or settled), by id: each is taken once.
  const handled = useRef(new Set<string>())
  // A match in play that this page has not taken (opened with one, another device, a kick-off whose answer was lost,
  // or last week's left over the reset): watch the rest of it, or settle one whose time is up (with the moment as first
  // decided, if it was).
  const unsettled = run?.match ?? ladderView?.lastWeekRun?.match ?? null
  useEffect(() => {
    const match = unsettled
    if (!match || !current || handled.current.has(match.id) || (phase.kind !== 'ready' && phase.kind !== 'window'))
      return
    handled.current.add(match.id)
    const sent = pendingKickOff(game.club.id, ladder)?.matchId === match.id ? pendingKickOff(game.club.id, ladder)!.team : current
    kickOffAnswered(game.club.id, ladder, match.id)
    setUnconfirmed(false)
    if (now < match.endsAt) {
      try {
        setPhase({ kind: 'match', match, ours: gauntletSide(ctx, ladder, match.week, sent.formation, sent.lineup).snapshot })
      }
      catch {
        // The team has changed since: the match is settled when its time is up instead.
        handled.current.delete(match.id)
      }
      return
    }
    void finish(match, null).then((outcome) => {
      refresh()
      if (outcome.kind === 'finished')
        setPhase({ kind: 'result', finish: outcome.finish, moment: 'not-reached', left: RESULT_SECONDS })
      else if (outcome.kind === 'refused')
        toast.push(formatError(outcome.error), 'error')
    })
  }, [unsettled, current, now, ctx, ladder, phase.kind, finish, refresh, toast, game.club.id])

  // Put away (another app, the screen off): the window is cancelled and auto-play stops. Coming back takes a tap.
  useEffect(() => {
    const away = () => {
      if (document.visibilityState !== 'hidden')
        return
      setPhase(shown => (shown.kind === 'window' ? { kind: 'ready' } : shown))
      if (auto) {
        setAuto(false)
        telemetry.track('gauntlet_autoplay_stopped', { ladder, rung, reason: 'away' })
      }
    }
    document.addEventListener('visibilitychange', away)
    return () => document.removeEventListener('visibilitychange', away)
  }, [auto, ladder, rung])

  // A match being played on another ladder: one at a time, so this one waits (and the window is called off).
  const elsewhere = data ? gauntletPlaying(data.ladders.filter(entry => entry.ladder !== ladder).flatMap(entry => [entry.run, entry.lastWeekRun].filter(item => item !== null)), now) : null
  if (elsewhere && phase.kind === 'window') {
    setAuto(false)
    setPhase({ kind: 'ready' })
  }

  const kicking = useRef(false)
  const kickOff = useCallback(() => {
    if (!current || kicking.current)
      return
    kicking.current = true
    const sent = kickOffFor(game.club.id, ladder, nextGauntletMatchId(week, ladder, run), current)
    kick.mutate({ team: sent.team, key: sent.key }, {
      onSettled: () => {
        kicking.current = false
      },
      onSuccess: (response) => {
        kickOffAnswered(game.club.id, ladder, sent.matchId)
        setUnconfirmed(false)
        saveLadderTeam(ladder, sent.team)
        handled.current.add(response.match.id)
        refresh()
        setPhase({ kind: 'match', match: response.match, ours: gauntletSide({ ...ctx, state: response.club.state, cards: response.cards }, ladder, response.match.week, sent.team.formation, sent.team.lineup).snapshot })
      },
      onError: (error) => {
        setAuto(false)
        setPhase({ kind: 'ready' })
        // Another ladder's match, this one's from another device, or this kick-off's own: shown once read again.
        refresh()
        if (finishMayRetry(error)) {
          setUnconfirmed(true)
          return
        }
        kickOffAnswered(game.club.id, ladder, sent.matchId)
        toast.push(formatError(error), 'error')
      },
    })
  }, [current, kick, ladder, refresh, ctx, toast, game.club.id, week, run])
  // The latest kick-off, for the window's timer, so the timer is not reset by every render.
  const kickOffRef = useRef(kickOff)
  useEffect(() => {
    kickOffRef.current = kickOff
  }, [kickOff])

  // The between-games window counts down (not while the team is being changed), then kicks off: never while the page
  // is hidden (a phone asleep can run a late timer before it says it was put away).
  useEffect(() => {
    if (phase.kind !== 'window' || editing || kick.isPending)
      return
    const timer = setTimeout(() => {
      if (document.visibilityState === 'hidden') {
        setAuto(false)
        setPhase({ kind: 'ready' })
      }
      else if (phase.left > 1) {
        setPhase({ kind: 'window', left: phase.left - 1 })
      }
      else {
        kickOffRef.current()
      }
    }, 1000)
    return () => clearTimeout(timer)
  }, [phase, editing, kick.isPending])

  // The result stays up a few seconds, then the next window (or the stuck screen) while auto-play is on.
  useEffect(() => {
    if (phase.kind !== 'result' || !auto)
      return
    const timer = setTimeout(() => {
      if (phase.left > 1) {
        setPhase({ ...phase, left: phase.left - 1 })
      }
      else if (gauntletStuck(winless, config)) {
        setAuto(false)
        telemetry.track('gauntlet_stuck_shown', { ladder, rung: phase.finish.run.rung })
        setPhase({ kind: 'stuck', rung: phase.finish.run.rung })
      }
      else {
        setPhase({ kind: 'window', left: config.gauntlet.lineupWindowSeconds })
      }
    }, 1000)
    return () => clearTimeout(timer)
  }, [phase, auto, winless, config, ladder])

  const onFinished = useCallback((finished: GauntletFinish, moment: string) => {
    refresh()
    if (finished.cleared !== null)
      telemetry.track('gauntlet_rung_cleared', { ladder, rung: finished.cleared })
    setWinless(count => (finished.cleared !== null ? 0 : count + 1))
    setPhase({ kind: 'result', finish: finished, moment, left: RESULT_SECONDS })
  }, [refresh, ladder])
  const onRefused = useCallback(() => {
    refresh()
    setAuto(false)
    setPhase({ kind: 'ready' })
  }, [refresh])

  const start = (again: boolean) => {
    setWinless(0)
    setAuto(true)
    telemetry.track('gauntlet_autoplay_started', { ladder, rung, again })
    setPhase({ kind: 'window', left: config.gauntlet.lineupWindowSeconds })
  }
  const stop = () => {
    setAuto(false)
    telemetry.track('gauntlet_autoplay_stopped', { ladder, rung, reason: 'stop' })
    if (phase.kind === 'window' || phase.kind === 'result')
      setPhase({ kind: 'ready' })
  }
  // Watching a result's replay stops auto-play and keeps the result on screen, with Play the next match to go on.
  const watchReplay = () => {
    if (!auto)
      return
    setAuto(false)
    telemetry.track('gauntlet_autoplay_stopped', { ladder, rung, reason: 'replay' })
  }
  // "Best team": the likeliest legal five to win, in any formation, whatever was saved.
  const best = () => {
    const top = gauntletBest(ctx, ladder, week, opponent)
    if (!top)
      return
    setTeam({ formation: top.formation, lineup: top.lineup })
    saveLadderTeam(ladder, { formation: top.formation, lineup: top.lineup })
  }

  if (gauntlet.query.isPending || (gauntlet.view && !data))
    return <LoadingState message="Loading the Gauntlet…" />
  if (!data || !ladderView)
    return <span className="text-muted">Connect to play the Gauntlet.</span>
  if (!data.open)
    return <span className="text-muted">{`The Gauntlet opens in ${leagueName(config.gauntlet.openTier, config)}.`}</span>
  if (!status.open) {
    return (
      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label={`${LADDER_NAME[ladder]} ladder`}>
        <span className="font-display text-accent">{LADDER_NAME[ladder]}</span>
        <span>{LADDER_RULE[ladder]}</span>
        <span className="text-sm text-muted">{status.closest ? `Closest: ${status.closest.name}, ${status.closest.have} of ${status.closest.need}. Sign more from one ${ladder === 'nations' ? 'nation' : 'album team'} to play it.` : 'Sign more players to play it.'}</span>
        <Link to={GAUNTLET_PAGE} className="btn btn-ghost min-h-11">Back to the Gauntlet</Link>
      </section>
    )
  }

  const strength = pick?.strength ?? 0
  const gap = formatSignedDiff(opponent.rating, strength, { decimals: 1 })
  const pays = gauntletReward(rung, config)
  const kit = kitOf(game)

  return (
    <div className="flex flex-col gap-3">
      <section className="flex flex-col gap-0.5 bg-raised p-3" aria-label="Ladder">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-accent">{`${LADDER_NAME[ladder]} · rung ${rung}`}</span>
          <span className="text-sm tabular-nums">{ladderView.rank ? `#${ladderView.rank} this week` : 'Not on the table yet'}</span>
        </div>
        <span className="text-sm">{LADDER_RULE[ladder]}</span>
        {pays.length > 0
          ? (
              <span className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted">Win it for</span>
                {pays.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} compact />)}
              </span>
            )
          : <span className="text-sm text-muted">This rung pays nothing more this week. The next chest is every tenth rung.</span>}
      </section>

      {phase.kind === 'match'
        ? <GauntletMatchView key={phase.match.id} game={game} ladder={ladder} match={phase.match} ours={phase.ours} onFinished={onFinished} onRefused={onRefused} />
        : null}

      {phase.kind === 'result'
        ? (
            <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Match result">
              <span className={`text-xl font-bold ${phase.finish.result === 'win' ? 'text-success' : phase.finish.result === 'loss' ? 'text-error' : 'text-warning'}`}>
                {`${phase.finish.result === 'win' ? 'Won' : phase.finish.result === 'draw' ? 'Drew' : 'Lost'} ${phase.finish.goalsFor}–${phase.finish.goalsAgainst}`}
              </span>
              {phase.finish.run.week !== week ? <span className="text-sm text-muted">Last week’s match: it counts on last week’s table. A new week has started.</span> : null}
              <span className="text-sm">
                {phase.finish.cleared !== null
                  ? `Rung ${phase.finish.cleared} cleared. On to rung ${phase.finish.run.rung}.`
                  : `Rung ${phase.finish.rung} again.${phase.moment === 'scored' ? '' : phase.moment === 'taken' ? ' The moment was missed.' : ''}`}
              </span>
              {phase.finish.rewards.length > 0 ? <span className="flex flex-wrap gap-2">{phase.finish.rewards.map((reward: Reward) => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span> : null}
              {/* Watching stops auto-play: the next match waits for Play the next match. */}
              <ResultReplay reportId={`gauntlet:${phase.finish.matchId}`} onOpen={watchReplay} />
              {auto
                ? <span className="text-sm text-muted" role="status">{`Next match in ${Math.max(0, phase.left)}s`}</span>
                : <button type="button" className="btn btn-primary min-h-12" onClick={() => start(false)}>{phase.finish.run.week !== week ? 'Play this week’s ladder' : 'Play the next match'}</button>}
            </section>
          )
        : null}

      {phase.kind === 'stuck'
        ? <GauntletStuck game={game} rung={phase.rung} winChance={pick?.odds.win ?? null} onChangeTeam={() => setEditing(true)} onKeepTrying={() => start(true)} />
        : null}

      {phase.kind === 'ready' || phase.kind === 'window'
        ? (
            <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Next match">
              <div className="flex items-baseline justify-between gap-2">
                <span className="pp-label">Next opponent</span>
                {phase.kind === 'window' ? <span className="font-bold text-accent tabular-nums" role="timer">{editing ? 'Paused' : `Kick-off in ${phase.left}s`}</span> : null}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-col">
                  <span className="font-display">{opponent.name}</span>
                  <span className="text-sm text-muted">{`${FORMATIONS[opponent.lineup.formation].name} · strength ${formatNumber(opponent.rating, { decimals: 1, trim: true })}`}</span>
                </div>
                <span className={`text-sm font-bold ${gap === '0.0' ? 'text-warning' : opponent.rating > strength ? 'text-error' : 'text-success'}`}>
                  {gap === '0.0' ? 'Even' : `${gap} ${opponent.rating > strength ? 'stronger' : 'weaker'}`}
                </span>
              </div>
              {current && score
                ? <LineupPitch formation={current.formation} lineup={current.lineup} byId={byId} score={score} kit={kit} onSlot={() => setEditing(true)} />
                : null}
              <span className="text-sm">{pick ? `Your ${FORMATIONS[pick.formation].name}: strength ${formatNumber(strength, { decimals: 1, trim: true })} · win ${formatPercent(pick.odds.win)}` : 'Pick a team inside the rule.'}</span>
              {side && side.boost > 0 ? <span className="text-sm text-success">{`Includes +${formatPercent(side.boost)} from the Tactics Room and this week's theme.`}</span> : null}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-outline min-h-11" onClick={() => setEditing(true)}>Change team</button>
                <button type="button" className="btn btn-outline min-h-11" onClick={best}>Best team</button>
              </div>
              {unconfirmed ? <span className="text-sm text-warning" role="status">Kick-off not confirmed. Checking the ladder; kicking off again sends the same team.</span> : null}
              {elsewhere
                ? (
                    <div className="flex flex-col gap-2" role="status">
                      <span className="text-sm text-warning">{`A match is being played on ${LADDER_NAME[elsewhere.ladder]}. One ladder at a time.`}</span>
                      <Link to={ladderPage(elsewhere.ladder)} className="btn btn-primary min-h-12">{`Resume ${LADDER_NAME[elsewhere.ladder]}`}</Link>
                    </div>
                  )
                : phase.kind === 'window'
                  ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" className="btn btn-ghost min-h-12" onClick={stop}>Stop</button>
                        <button type="button" className="btn btn-primary min-h-12" disabled={!pick || kick.isPending} onClick={kickOff}>Kick off now</button>
                      </div>
                    )
                  : <button type="button" className="btn btn-primary min-h-12" disabled={!pick} onClick={() => start(false)}>{run ? 'Play on auto' : 'Start this week'}</button>}
            </section>
          )
        : null}

      {phase.kind === 'match' && auto ? <button type="button" className="btn btn-ghost min-h-11" onClick={stop}>Stop after this match</button> : null}

      <GauntletBoard ladder={ladderView} />
      <Link to={GAUNTLET_PAGE} className="btn btn-ghost min-h-11">Back to the Gauntlet</Link>

      {current
        ? (
            <GauntletTeamSheet
              key={editing ? 'open' : 'closed'}
              open={editing}
              game={game}
              ladder={ladder}
              week={week}
              opponent={opponent}
              team={current}
              onUse={(next) => {
                setTeam(next)
                saveLadderTeam(ladder, next)
                setEditing(false)
              }}
              onClose={() => setEditing(false)}
            />
          )
        : null}
    </div>
  )
}
