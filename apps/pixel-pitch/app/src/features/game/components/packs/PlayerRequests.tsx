import type { GameResponse, PlayerRequest, RequestKind, RequestMatch } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { dayIndex, leagueName, REQUEST_KINDS, requestBlock, requestMatches, skillOf, transfersNow } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useMemo, useState } from 'react'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf } from '../../lib/club'
import { RARITY_LABEL, RARITY_TEXT } from '../../lib/packs'
import { useGameAction } from '../../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { Icon, PlayerSprite } from '../sprites'
import { NationFlag } from '../squad/Chemistry'
import { REQUEST_WORDS, requestTargets } from './request-targets'
import { TransferPlayerSheet } from './TransferPlayerSheet'

/**
 * Player Requests: ask for one footballer by what they are, see everyone who fits at their exact price, and choose
 * before paying. Dearer than the transfer list, one a day, and it uses one of the day's signings. The day and price
 * the player saw go with the purchase, so a list that moved on is refused rather than charged differently.
 */
export function PlayerRequests({ game, busy, initial }: { game: GameResponse, busy: boolean, initial?: PlayerRequest }) {
  const config = useGameConfig()
  const toast = useToast()
  const { data: catalogue, lookup } = useCatalogue()
  const [kind, setKind] = useState<RequestKind>(initial?.kind ?? 'position')
  const [target, setTarget] = useState(initial?.target ?? '')
  const [looking, setLooking] = useState<RequestMatch | null>(null)
  const buy = useGameAction((input: { request: PlayerRequest, playerId: string, day: number, price: number }) => gameApi.buyRequest(input))

  const targets = useMemo(() => (catalogue ? requestTargets(kind, game, catalogue, lookup, config) : []), [kind, game, catalogue, lookup, config])
  const chosen = targets.some(entry => entry.value === target) ? target : (targets[0]?.value ?? '')
  const request = useMemo<PlayerRequest>(() => ({ kind, target: chosen }), [kind, chosen])
  const ctx = { state: game.club.state, cards: game.cards, catalogue: catalogue ?? [], config, now: game.now }
  const matches = useMemo(() => (catalogue && chosen ? requestMatches(request, { state: game.club.state, cards: game.cards, catalogue, config }) : []), [catalogue, chosen, request, game, config])

  if (!catalogue || !config.matchday.switches.recruitment)
    return null
  const block = requestBlock(ctx)
  const day = dayIndex(game.now, config)

  if (game.club.state.league.tier < config.market.requests.fromTier) {
    return (
      <section className="flex flex-col gap-1 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Player Requests">
        <span className="pp-label">Player Requests</span>
        <span className="text-sm text-muted">{`Ask for the exact footballer you want. Opens in ${leagueName(config.market.requests.fromTier, config)}.`}</span>
      </section>
    )
  }

  const buyButton = (match: RequestMatch, size: string, onBought?: () => void) => {
    const short = Math.max(0, match.price - game.club.state.coins)
    const top = match.player.rarity === 'star' || match.player.rarity === 'legend'
    const weekly = top && transfersNow(game.club.state, game.now, config).topBuys >= config.market.transfer.topBuysPerWeek
    const reason = block ?? (weekly ? 'No Stars left this week' : short > 0 ? `${short.toLocaleString('en-GB')} coins short` : null)
    return (
      <button
        type="button"
        className={`btn btn-accent btn-sm h-auto min-h-11 shrink-0 flex-col gap-0 px-2 py-1 leading-none ${size}`}
        aria-label={reason ? `${match.player.name}: ${reason}` : `Sign ${match.player.name} for ${match.price.toLocaleString('en-GB')} coins`}
        disabled={busy || buy.isPending || reason !== null}
        onClick={() => buy.mutate({ request, playerId: match.player.id, day, price: match.price }, {
          onSuccess: () => {
            telemetry.track('request_signed', { kind: request.kind })
            toast.push(match.stacks ? `${match.player.name}: a copy on their card` : `${match.player.name} signed`, 'success')
            onBought?.()
          },
          onError: error => toast.push(formatError(error), 'error'),
        })}
      >
        <span className="flex items-center gap-1">
          <Icon path="icons/currency_coin.png" />
          {match.price.toLocaleString('en-GB')}
        </span>
        {short > 0 && !block ? <span className="text-xs font-normal">{`${short.toLocaleString('en-GB')} short`}</span> : null}
      </button>
    )
  }

  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Player Requests">
      <div className="flex items-baseline justify-between gap-2">
        <span className="pp-label">Player Requests</span>
        <span className="text-sm text-muted">{block ? 'Made today' : `${config.market.requests.perDay} a day`}</span>
      </div>
      <span className="text-sm text-muted">{`Ask for the footballer you want and choose before you pay. ${config.market.requests.priceMultiple} times the list price, and it uses one of the day's signings.`}</span>
      {block ? <span className="text-sm text-warning">{block}</span> : null}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Ask for</span>
          <select className="select min-h-11 bg-base-200 text-base" value={kind} onChange={event => setKind(event.target.value as RequestKind)}>
            {REQUEST_KINDS.map(value => <option key={value} value={value}>{REQUEST_WORDS[value].label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">{REQUEST_WORDS[kind].pick}</span>
          <select className="select min-h-11 bg-base-200 text-base" value={chosen} disabled={targets.length === 0} onChange={event => setTarget(event.target.value)}>
            {targets.map(entry => <option key={entry.value} value={entry.value}>{entry.label}</option>)}
          </select>
        </label>
      </div>
      {targets.length === 0
        ? <span className="text-sm text-muted">{kind === 'duplicate' ? 'Every player you have is at the top star.' : 'Your album is complete.'}</span>
        : matches.length === 0
          ? <span className="text-sm text-muted">Nobody fits that yet.</span>
          : (
              <ul className="flex flex-col gap-1.5" aria-label={`${matches.length} ${matches.length === 1 ? 'footballer fits' : 'footballers fit'}`}>
                {matches.map(match => (
                  <li key={match.player.id} className="flex items-center gap-2.5 bg-base-200 px-2 py-1.5">
                    <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left" aria-label={`${match.player.name}: see stats`} onClick={() => setLooking(match)}>
                      <PlayerSprite player={match.player} kit={kitOf(game)} scale={2} />
                      <span className="flex min-w-0 flex-1 flex-col leading-tight">
                        <span className="flex items-center gap-1.5">
                          <NationFlag nation={match.player.nation} />
                          <span className="truncate">{match.player.name}</span>
                        </span>
                        <span className="truncate text-sm">
                          <span className="text-muted">{`${match.player.position} · `}</span>
                          <span className={RARITY_TEXT[match.player.rarity]}>{RARITY_LABEL[match.player.rarity]}</span>
                          <span className="text-muted">{` · ${match.player.rating} · ${config.skills.defs[skillOf(match.player, config)].name}${match.stacks ? ' · copy' : ''}`}</span>
                        </span>
                      </span>
                    </button>
                    {buyButton(match, 'w-28')}
                  </li>
                ))}
              </ul>
            )}
      <BottomSheet open={looking !== null} title={looking?.player.name ?? ''} onClose={() => setLooking(null)}>
        {looking
          ? (
              <div className="flex flex-col gap-3">
                <TransferPlayerSheet player={looking.player} game={game} />
                {buyButton(looking, 'w-full min-h-12', () => setLooking(null))}
              </div>
            )
          : null}
      </BottomSheet>
    </section>
  )
}
