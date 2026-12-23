import type { GameResponse, PassTrack, Reward } from '@ld/pixel-pitch-core'
import { maxXp, seasonDaysLeft, tierReached } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { RewardText } from './RewardText'

const SUMMARY_ORDER: Array<Reward['kind']> = ['gems', 'coins', 'tokens', 'packs', 'starPacks', 'signing', 'kit', 'energy']
const plural = (amount: number, one: string, many: string) => `${amount.toLocaleString('en-GB')} ${amount === 1 ? one : many}`
const SUMMARY_WORDS: Record<Reward['kind'], [string, string]> = {
  gems: ['gem', 'gems'],
  coins: ['coin', 'coins'],
  tokens: ['token', 'tokens'],
  packs: ['pack', 'packs'],
  starPacks: ['Star pack', 'Star packs'],
  signing: ['Star Signing', 'Star Signings'],
  kit: ['kit', 'kits'],
  energy: ['extra energy', 'extra energy'],
}

/** Everything the premium track pays this season, added up from the config so it can never disagree with the tiers. */
function premiumSummary(rewards: Reward[]) {
  const totals = new Map<Reward['kind'], number>()
  for (const reward of rewards)
    totals.set(reward.kind, (totals.get(reward.kind) ?? 0) + reward.amount)
  return SUMMARY_ORDER.filter(kind => totals.has(kind)).map(kind => plural(totals.get(kind)!, ...SUMMARY_WORDS[kind])).join(', ')
}

/** Tiers past the one reached that are listed before "All 30": what is coming, without a wall of it. */
const AHEAD = 5

/**
 * The four-week League Pass season: 30 tiers earned with XP, a free reward track and a premium one. The list opens on
 * the first tier with something to claim (or the one just reached) and the next few; the rest is behind "All 30".
 */
export function PassScreen({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const { state } = game.club
  const claim = useGameAction((input: { track: PassTrack, tier: number }) => gameApi.claimPassTier(input.track, input.tier))
  const reached = tierReached(state, config)
  const tiers = config.pass.premium.length
  const daysLeft = seasonDaysLeft(game.now, config)
  const hasPass = state.idle.hasPass
  const canClaim = (track: PassTrack, tier: number) => {
    const reward = track === 'free' ? config.pass.free[tier - 1] : config.pass.premium[tier - 1]
    const claimed = track === 'free' ? state.pass.claimedFree : state.pass.claimedPremium
    return Boolean(reward) && tier <= reached && !claimed.includes(tier) && (track === 'free' || hasPass)
  }
  const [all, setAll] = useState(false)
  // Where the list starts is settled when the screen opens: a tier claimed here stays, so nothing moves under a tap.
  const [opened] = useState(() => {
    const first = Array.from({ length: reached }, (_, index) => index + 1).find(tier => canClaim('free', tier) || canClaim('premium', tier))
    return first ?? Math.max(1, reached)
  })
  // A new season that starts while the screen is open begins again at tier 1.
  const from = Math.min(opened, Math.max(1, reached))
  const listed = Array.from({ length: tiers }, (_, index) => index + 1).filter(tier => all || (tier >= from && tier <= reached + AHEAD))

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2 border-2 border-slate bg-base-100 p-3" aria-label="Season">
        <div className="flex items-baseline justify-between">
          <h2>This season</h2>
          <span className="text-muted">{`${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}</span>
        </div>
        <div className="flex items-baseline justify-between text-lg">
          <span>{`Tier ${reached} / ${tiers}`}</span>
          <span className="tabular-nums text-muted">{`${state.pass.xp} / ${maxXp(config)} XP`}</span>
        </div>
        <div className="h-3 w-full bg-base-300" role="progressbar" aria-label="Pass XP" aria-valuenow={state.pass.xp} aria-valuemin={0} aria-valuemax={maxXp(config)}>
          <div className="h-full bg-primary" style={{ width: `${(state.pass.xp / maxXp(config)) * 100}%` }} />
        </div>
        <span className="text-muted">{`Earn XP from matches, packs, the arcade and goals. ${config.pass.xpPerTier} XP a tier.`}</span>
        <span className={hasPass ? 'text-success' : 'text-muted'}>
          {hasPass ? 'League Pass active for this season: both tracks, bigger shelf and trays.' : 'Free track. The League Pass adds the premium track (two Star Signings and the season\'s kits), and unlocks every tier you have already reached.'}
        </span>
        <span>{`Premium track in full: ${premiumSummary(config.pass.premium)}.`}</span>
        {hasPass ? null : <Link to="/shop?from=pass" className="btn btn-primary min-h-11 font-display text-xs">Get the League Pass</Link>}
        <span className="text-muted">Anything you reach but do not claim is paid to you when the season ends.</span>
      </section>

      <div className="sticky -top-4 z-10 -mx-4 grid grid-cols-[3rem_1fr_1fr] gap-2 border-b-2 border-slate bg-base-200 px-6 py-2 font-display text-xs" aria-hidden="true">
        <span>#</span>
        <span>Free</span>
        <span className="text-accent">League Pass</span>
      </div>
      <ol className="-mt-3 flex flex-col gap-1" aria-label="Tiers">
        {listed.map((tier) => {
          const index = tier - 1
          const unlocked = tier <= reached
          const cell = (track: PassTrack) => {
            const reward = track === 'free' ? config.pass.free[index] : config.pass.premium[index]
            const claimed = (track === 'free' ? state.pass.claimedFree : state.pass.claimedPremium).includes(tier)
            if (!reward)
              return <span className="flex min-h-11 items-center text-muted">None</span>
            return (
              <div className="flex flex-col items-start gap-1">
                <RewardText reward={reward} />
                {/* Every state is the Claim button's height, so claiming does not move the rows below. */}
                {claimed
                  ? reward.kind === 'kit'
                    ? <Link to={`/club/look?kit=${reward.id ?? ''}`} className="btn btn-xs btn-outline min-h-11 px-3">Wear it now</Link>
                    : <span className="flex min-h-11 items-center text-success">Claimed</span>
                  : canClaim(track, tier)
                    ? <button type="button" data-sound="collect" className="btn btn-xs btn-primary min-h-11 px-3" aria-label={`Claim ${track} tier ${tier}`} disabled={claim.isPending} onClick={() => claim.mutate({ track, tier }, { onSuccess: () => telemetry.track('pass_tier_claimed', { track, tier }), onError: error => toast.push(formatError(error), 'error') })}>Claim</button>
                    : unlocked ? <span className="flex min-h-11 items-center leading-tight text-muted">Needs the League Pass</span> : null}
              </div>
            )
          }
          return (
            <li key={tier} className={`grid grid-cols-[3rem_1fr_1fr] items-center gap-2 border-2 p-2 ${unlocked ? 'border-slate bg-base-100' : 'border-base-300 opacity-70'}`} aria-label={`Tier ${tier}, ${unlocked ? 'reached' : 'not reached yet'}`}>
              <span className="font-display text-xs">{tier}</span>
              <div aria-label={`Tier ${tier} free reward`}>{cell('free')}</div>
              <div className={`-my-2 -mr-2 self-stretch border-l-2 border-accent/60 p-2 ${hasPass ? '' : 'bg-accent/10'}`} aria-label={`Tier ${tier} League Pass reward`}>{cell('premium')}</div>
            </li>
          )
        })}
      </ol>
      {all || listed.length === tiers ? null : <button type="button" className="btn btn-outline min-h-11" onClick={() => setAll(true)}>{`All ${tiers} tiers`}</button>}
    </div>
  )
}
