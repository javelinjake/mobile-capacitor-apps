import type { GameResponse } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { BottomSheet } from '@ld/mobile-ui'
import { assistantWarmup, chanceRival, generateRivals, kickoffPrice, matchOdds, matchWarmup, paidFriendliesLeft, sideOf } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { Link } from 'react-router'
import { currentScore, kitOf, nextRival, rivalSide } from '../lib/club'
import { friendliesLeft as friendliesLeftToday } from '../lib/kickoff'
import { useServerNow } from '../lib/server-clock'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { Countdown } from './Countdown'
import { KickoffSheet } from './KickoffSheet'
import { RivalShield } from './RivalShield'
import { Crest } from './sprites'
import { WarmupPanel } from './WarmupCard'

/** Time left on a live moment, rounded up so it never reads 0 while it can still be taken. */
const minutesLeft = (ms: number) => `${Math.max(1, Math.ceil(ms / 60_000))} min`

function Side({ crest, name, rating, ours }: { crest: ReactNode, name: string, rating: number, ours: boolean }) {
  return (
    <div className="flex w-26 flex-col items-center gap-0.5 text-center">
      {crest}
      <span className="w-full truncate font-semibold text-white">{name}</span>
      <span className={`px-1.5 text-sm font-bold ${ours ? 'bg-primary text-primary-content' : 'bg-base-200 text-white'}`} aria-label={`rated ${rating}`}>{rating}</span>
    </div>
  )
}

/**
 * The next league match, the biggest thing on the club screen: who, when, the chances with the lineup as it is, and
 * the two things to do before it (set the lineup, warm up). In the opening run the player kicks it off when ready;
 * after it, a few a day can be brought forward with gems. A friendly can be played now, while you wait.
 */
export function MatchHero({ game, onKickoff }: { game: GameResponse, onKickoff: () => void }) {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const now = useServerNow(game)
  const [warming, setWarming] = useState(false)
  // The line-up is checked before any match kicks off: the sheet shows it, then kicks off.
  const [checking, setChecking] = useState<'league' | 'friendly' | null>(null)
  const { state } = game.club
  const rival = nextRival(game, config)
  const score = currentScore(game, lookup, config)
  // The player's own warm-up or the office assistant's, the bigger, as the server will play it.
  const warmup = matchWarmup(state, config, state.league.nextKickoffAt)
  const assistant = assistantWarmup(state, config, state.league.nextKickoffAt)
  const tried = state.warmupTriedFor === state.league.fixtureNo
  const odds = matchOdds(sideOf(state.formation, score), rivalSide(rival), config, warmup)
  const paidLeft = paidFriendliesLeft(state, config, now)
  const friendliesLeft = friendliesLeftToday(state, config, now)
  const best = formatPercent(config.match.warmupGold, { signed: true })
  const price = kickoffPrice(state, config, now)
  // The league match just kicked off still has its moment to take: that comes before the next one.
  const live = state.live && state.live.fixtureNo >= 0 && state.live.expiresAt !== null && state.live.expiresAt > now ? state.live : null

  return (
    <section id="next-match" className="pp-grass flex flex-col gap-3 p-3.5 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Next match">
      <div className="flex justify-between text-xs font-semibold tracking-wider text-white uppercase">
        <span>{`Matchday ${state.league.fixtureNo + 1} · League`}</span>
        <span>Kick-off in</span>
      </div>
      <div className="flex items-center justify-between">
        <Side ours name={game.club.name} rating={score.overall} crest={<Crest crest={game.club.crest} kit={kitOf(game)} scale={2} />} />
        <div className="text-center">
          <div className="text-3xl leading-none font-bold whitespace-nowrap text-white [text-shadow:3px_3px_0_var(--color-base-200)]">
            <Countdown to={state.league.nextKickoffAt} now={now} onDone={onKickoff} />
          </div>
        </div>
        <Side ours={false} name={rival.name} rating={rival.rating} crest={<RivalShield index={rival.index} />} />
      </div>

      <div>
        <div className="flex h-3 gap-0.5 shadow-[0_0_0_2px_var(--color-base-200)]" aria-hidden="true">
          <span className="bg-success" style={{ width: formatPercent(odds.win) }} />
          <span className="bg-warning" style={{ width: formatPercent(odds.draw) }} />
          <span className="bg-error" style={{ width: formatPercent(odds.loss) }} />
        </div>
        <div className="mt-1 flex justify-between text-sm font-semibold text-white">
          <span>{`Win ${formatPercent(odds.win)}`}</span>
          <span>{`Draw ${formatPercent(odds.draw)}`}</span>
          <span>{`Loss ${formatPercent(odds.loss)}`}</span>
        </div>
      </div>

      {live
        ? (
            // The moment is from the match just played, not the one counting down above: say which, and how long is left.
            // It opens on the moment itself, not the whole match again from kick-off.
            <Link to={`/match/${live.fixtureNo}?moment=1`} className="btn btn-warning h-auto min-h-13 justify-between py-2 text-lg">
              <span className="flex min-w-0 flex-col items-start text-left">
                <span>Take your live moment</span>
                <span className="text-sm font-semibold">{`From Match ${live.fixtureNo + 1} v ${generateRivals(live.tier, config)[chanceRival(live, config)]?.name ?? 'your last rival'} · ${minutesLeft(live.expiresAt! - now)} left`}</span>
              </span>
              <span className="shrink-0 text-sm">›</span>
            </Link>
          )
        : (
            <button
              type="button"
              className={`btn h-13 justify-between ${price.free ? 'btn-warning text-lg' : 'btn-outline'}`}
              disabled={!price.free && (price.left < 1 || state.idle.gems < price.gems)}
              data-hint="kickoff"
              onClick={() => setChecking('league')}
            >
              <span>{!price.free && price.left < 1 ? 'No more early kick-offs today' : 'Kick off now'}</span>
              <span className="text-sm font-semibold">{price.free ? 'Free until your first promotion' : price.left < 1 ? 'More tomorrow' : `${price.gems} gems · ${price.left} left today`}</span>
            </button>
          )}

      <div className="flex gap-2.5">
        <Link to="/squad" className="btn btn-primary h-13 flex-2 text-lg">Set lineup</Link>
        <button
          type="button"
          className={`btn h-13 flex-1 flex-col gap-0 text-sm leading-tight ${tried ? 'btn-success' : 'btn-accent'}`}
          aria-label={tried ? `Warmed up: ${formatPercent(state.league.warmupBonus, { signed: true })} attack` : 'Warm up'}
          onClick={() => setWarming(true)}
        >
          {tried
            ? (
                <>
                  <span>Warmed up</span>
                  <span>{`${formatPercent(state.league.warmupBonus, { signed: true })} ATK`}</span>
                </>
              )
            : (
                <>
                  <span>Warm up</span>
                  <span>{`${best} ATK`}</span>
                </>
              )}
        </button>
      </div>

      <button
        type="button"
        className="btn btn-outline min-h-11 justify-between"
        disabled={friendliesLeft < 1}
        onClick={() => setChecking('friendly')}
      >
        <span>{friendliesLeft < 1 ? 'No more friendlies today' : 'Play a friendly now'}</span>
        <span className="text-sm font-semibold text-muted">
          {friendliesLeft < 1 ? 'More tomorrow' : paidLeft > 0 ? `${config.friendly.lossCoins}–${config.friendly.winCoins} coins · ${paidLeft} left` : `For fun · ${friendliesLeft} left today`}
        </span>
      </button>
      {assistant > 0 ? <span className="text-center text-sm text-white">{`Your assistant warms the side up: ${formatPercent(assistant, { signed: true })} attack unless your own warm-up is better.`}</span> : null}
      <span className="-mt-1 text-center text-sm text-white">{price.free ? 'Kick off when you are ready, or the match plays itself at kick-off.' : 'The league match plays itself at kick-off with your lineup.'}</span>

      <KickoffSheet game={game} open={checking !== null} kind={checking ?? 'league'} onClose={() => setChecking(null)} />
      <BottomSheet open={warming} title="Warm-up" onClose={() => setWarming(false)}>
        <WarmupPanel game={game} onDone={() => setWarming(false)} />
      </BottomSheet>
    </section>
  )
}
