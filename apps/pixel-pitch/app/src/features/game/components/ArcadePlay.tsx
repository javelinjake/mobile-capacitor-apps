import type { AnyTaps, Cabinet, GameResponse, PlayResult } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { bestIn, energyAt, hotCabinet, medalIn, medalLevel, MEDALS, medalTargets } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatPercent } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ICONS, PixelIcon } from '@/components/layout/GameChrome'
import { buzz } from '@/lib/haptics/haptics'
import { play } from '@/lib/sound/sound'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { CABINETS, topScore } from '../lib/cabinets'
import { medalName } from '../lib/medals'
import { hasPlayed, markPlayed } from '../lib/played'
import { refused } from '../lib/refused'
import { useServerNow } from '../lib/server-clock'
import { useGemConfirm } from '../lib/use-gem-confirm'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { AdRewardButton } from './AdRewardButton'
import { cabinetGame } from './cabinet-games'
import { EnergyBar } from './EnergyBar'
import { MedalTargets } from './Medals'
import { PlayTuning } from './PlayTuning'
import { RewardText } from './RewardText'
import { Settle } from './Settle'
import { Icon } from './sprites'

type Phase = 'intro' | 'playing' | 'result'

/** One play of a cabinet: start (the server issues the ticket), play, send the taps, see what it paid. */
export function ArcadePlay({ game, cabinet }: { game: GameResponse, cabinet: Cabinet }) {
  const config = useGameConfig()
  const toast = useToast()
  const [search] = useSearchParams()
  const [phase, setPhase] = useState<Phase>('intro')
  const [result, setResult] = useState<(GameResponse & PlayResult) | null>(null)
  const start = useGameAction((paid: boolean) => gameApi.startPlay(cabinet, paid))
  const finish = useGameAction((taps: AnyTaps) => gameApi.finishPlay(cabinet, taps))
  const info = CABINETS.find(entry => entry.cabinet === cabinet)!
  const { state } = game.club
  // The running server clock, not the last answer's: energy comes back, and today's game changes, while this is open.
  const now = useServerNow(game)
  const energy = energyAt(state, config, now)
  const paid = energy < 1
  const hot = hotCabinet(now, config) === cabinet
  const best = bestIn(state, cabinet, state.league.tier)
  const targets = medalTargets(cabinet, config)
  const medal = medalIn(state, cabinet, state.league.tier)
  const ticket = state.ticket?.kind === cabinet ? state.ticket : null
  /** A ticket the server has refused to score: the intro goes back to a normal Start, which replaces it. */
  const [refusedTicket, setRefusedTicket] = useState<string | null>(null)
  // A play already paid for (energy or gems) and left part-way: the player left, or the app was closed. It is finished
  // on the same ticket, so it costs nothing again and its seed, league and paid flag score it as the first start would.
  const open = phase === 'intro' && ticket && ticket.id !== refusedTicket ? ticket : null
  const bonus = formatPercent(config.cabinets.hotBonus, { signed: true })
  /** Whether the play being finished (or just finished) was bought with gems: it pays coins, not tokens. */
  const [ticketPaid, setTicketPaid] = useState(false)
  // After the first play of a game the rules are known: the intro is short and they wait behind the info button.
  const [familiar] = useState(() => hasPlayed(cabinet))
  const [rulesOpen, setRulesOpen] = useState(false)
  /** Back on the intro from a result: its Start sits where the last tap of the game landed, so it waits a moment. */
  const [again, setAgain] = useState(false)
  const playAgain = () => {
    setAgain(true)
    setPhase('intro')
  }

  const resume = () => {
    if (!open)
      return
    setTicketPaid(open.paid)
    telemetry.track('arcade_resumed', { cabinet })
    setPhase('playing')
  }
  const gemConfirm = useGemConfirm(game.club.state.idle.gems)
  const startPlay = () => start.mutate(paid, {
    onSuccess: (response) => {
      // The server decides whether this play was bought with gems (never while there is energy): go by its ticket.
      const bought = response.club.state.ticket?.paid ?? paid
      setTicketPaid(bought)
      markPlayed(cabinet)
      telemetry.track('arcade_played', { cabinet, paid: bought })
      setPhase('playing')
    },
    onError: error => toast.push(formatError(error), 'error'),
  })
  // A play bought with gems asks first; one on energy starts at once.
  const begin = () => (paid ? gemConfirm.ask({ gems: config.cabinets.gemPlayCost, what: 'an extra play', note: 'It pays coins and Pass XP, not tokens.', run: startPlay }) : startPlay())
  const submit = (taps: AnyTaps) => finish.mutate(taps, {
    onSuccess: (response) => {
      if (response.medals.length > 0) {
        play('upgrade')
        buzz('success')
      }
      else if (response.newBest) {
        play('score_up')
      }
      const level = medalLevel(response.score, response.targets)
      telemetry.track('arcade_finished', { cabinet, score: response.score, medal: level > 0 ? MEDALS[level - 1] : 'none' })
      setResult(response)
      setPhase('result')
    },
    onError: (error) => {
      toast.push(formatError(error), 'error')
      // Offline or a server fault: the play can still be finished later. Refused: it never can, so Start again.
      if (refused(error) && ticket)
        setRefusedTicket(ticket.id)
      setPhase('intro')
    },
  })

  if (phase === 'playing' && ticket) {
    const Game = cabinetGame(cabinet)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-primary">{info.name}</h2>
        {finish.isPending ? <span className="text-muted">Checking your play…</span> : null}
        <PlayTuning ticket={ticket}><Game key={ticket.id} seed={ticket.seed} onFinish={submit} /></PlayTuning>
      </div>
    )
  }

  if (phase === 'result' && result) {
    const energyLeft = energyAt(result.club.state, config, result.now)
    const top = result.max
    const verdict = result.newBest
      ? (result.previousBest > 0 ? 'New best!' : 'First score on the board!')
      : result.score === 0 && result.previousBest === 0
        ? 'Nothing on the board yet. Have another go.'
        : result.score === result.previousBest
          ? 'Level with your best.'
          : `${result.previousBest - result.score} off your best of ${result.previousBest}.`
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-col items-center gap-3 border-2 border-primary bg-base-100 p-4" aria-label="Result">
          <span className="bg-primary px-2 py-0.5 font-display text-xs text-primary-content">GAME OVER</span>
          <h2 className="text-primary">{info.name}</h2>
          <span className="text-lg tabular-nums">{`Score ${result.score} of ${top}`}</span>
          <span className="flex items-center gap-2 font-display text-lg text-success tabular-nums" aria-label={ticketPaid ? 'Coins earned' : 'Tokens earned'}>
            <Icon path={ticketPaid ? 'icons/currency_coin.png' : 'icons/currency_token.png'} />
            {ticketPaid ? `+${result.coins} coins` : `+${result.tokens} tokens`}
          </span>
          <span className="text-sm text-muted">{ticketPaid ? 'Added to your coins.' : `Added to your tokens: you have ${result.club.state.tokens}.`}</span>
          {result.hot && !ticketPaid ? <span className="text-warning">{`Includes ${bonus} for today's game.`}</span> : null}
          <span className={result.newBest ? 'text-xl text-success' : 'text-lg text-muted'} role="status">{verdict}</span>
          {result.medals.length > 0
            ? (
                <div className="flex flex-col items-center gap-1" aria-label="Medals earned">
                  <span className="font-display text-sm text-warning">{`${result.medals.map(medalName).join(', ')} medal${result.medals.length > 1 ? 's' : ''}!`}</span>
                  <span className="text-sm">
                    {result.rewards.map((reward, index) => (
                      <span key={result.medals[index]}>
                        {index > 0 ? ' · ' : ''}
                        <RewardText reward={reward} />
                      </span>
                    ))}
                  </span>
                </div>
              )
            : null}
          <MedalTargets targets={result.targets} level={medalIn(result.club.state, cabinet, result.tier)} />
          {result.tokens === 0 && result.coins === 0 ? <span className="text-muted">Nothing this time. Try again.</span> : null}
        </div>
        <Settle>
          {energyLeft > 0
            ? <button type="button" className="btn btn-primary min-h-12 w-full font-display text-xs" onClick={playAgain}>{`Play again · ${energyLeft} energy left`}</button>
            : (
                <>
                  <EnergyBar game={result} />
                  <AdRewardButton game={game} reward="arcade" label="One more play" onDone={playAgain} />
                  <Link to={`/arcade/${cabinet}?paid=1`} className="btn btn-outline min-h-12" onClick={playAgain}>{`Extra play · ${config.cabinets.gemPlayCost} gems`}</Link>
                </>
              )}
          <Link to="/arcade" className="btn btn-outline min-h-12 w-full">Back to the arcade</Link>
        </Settle>
      </div>
    )
  }

  const rules = (
    <>
      <span className="text-lg">{info.how}</span>
      <span className="text-sm text-muted">Each medal pays once the first time: bronze coins, silver tokens, gold gems. A play bought with gems keeps its score but wins no medal.</span>
      <span className="text-muted">{`Up to ${config.cabinets.playMaxTokens} tokens a play, in proportion to your score; ${bonus} on today's game.`}</span>
    </>
  )
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-primary">{info.name}</h2>
        {familiar
          ? (
              <button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center bg-raised text-muted" aria-label={`How ${info.name} works`} onClick={() => setRulesOpen(true)}>
                <PixelIcon d={ICONS.info.d} viewBox={ICONS.info.viewBox} size={20} />
              </button>
            )
          : null}
      </div>
      {familiar ? null : rules}
      <span className="text-lg tabular-nums">{best > 0 ? `Your best in this league: ${best} / ${topScore(cabinet, config)}` : 'Not played in this league yet'}</span>
      <MedalTargets targets={targets} level={medal} />
      {hot ? <span className="text-warning">{`This is today's game: ${bonus} tokens.`}</span> : null}
      <EnergyBar game={game} />
      {open ? <span className="text-muted">Your last play here was left part-way. Finish it: it is already paid for.</span> : null}
      {paid && !open
        ? (
            <>
              <span className="text-muted">{`Out of energy. An extra play costs ${config.cabinets.gemPlayCost} gems and pays coins and Pass XP, not tokens.`}</span>
              <AdRewardButton game={game} reward="arcade" label="One more play, with tokens" />
            </>
          )
        : null}
      {search.get('paid') && !paid && !open ? <span className="text-muted">You still have energy, so this one uses that instead of gems.</span> : null}
      <Settle active={again}>
        {open
          ? <button type="button" className="btn btn-primary min-h-12 font-display text-xs" data-hint="cabinet-play" onClick={resume}>Finish your play</button>
          : (
              <button type="button" className="btn btn-primary min-h-12 font-display text-xs" disabled={start.isPending} data-hint="cabinet-play" onClick={begin}>
                {paid ? `Start · ${config.cabinets.gemPlayCost} gems` : 'Start · 1 energy'}
              </button>
            )}
        <Link to="/arcade" className="btn btn-ghost min-h-11">Back</Link>
      </Settle>
      {gemConfirm.dialog}
      <BottomSheet open={rulesOpen} title={`How ${info.name} works`} onClose={() => setRulesOpen(false)}>
        <div className="flex flex-col gap-3 pb-2">{rules}</div>
      </BottomSheet>
    </div>
  )
}
