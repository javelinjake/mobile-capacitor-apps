import type { GameResponse, OfferKind, Player, Position } from '@ld/pixel-pitch-core'
import { dayIndex, packOffer, usedToday } from '@ld/pixel-pitch-core'
import { useState } from 'react'
import { kitOf } from '../../lib/club'
import { RARITY_LABEL, RARITY_TEXT } from '../../lib/packs'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { Icon, PlayerSprite } from '../sprites'

const POSITIONS: Array<{ position: Position, label: string }> = [
  { position: 'GK', label: 'Keeper' },
  { position: 'DEF', label: 'Defender' },
  { position: 'MID', label: 'Midfielder' },
  { position: 'FWD', label: 'Forward' },
]

/** A buy of a player offer: what kind, the players the player was shown (sent back to the server), and the position. */
export type BoughtPackBuy = (kind: OfferKind, shown: string[], position?: Position) => void

/**
 * The three players an offer holds, shown before buying: coins and tokens can come from things bought with money,
 * so nothing they buy is a surprise (see `packOffer`). Three rows of a fixed height, so nothing moves when the
 * catalogue arrives.
 */
function OfferPlayers({ game, players, label }: { game: GameResponse, players: Player[] | null, label: string }) {
  const owned = new Set(game.cards.map(card => card.playerId))
  return (
    <ul className="flex w-full flex-col gap-1" aria-label={label}>
      {Array.from({ length: 3 }, (_, slot) => {
        const player = players?.[slot]
        return (
          <li key={player ? `${slot}:${player.id}` : slot} className="flex h-11 items-center gap-1.5 bg-base-200 px-1.5 text-left">
            {player
              ? (
                  <>
                    <PlayerSprite player={player} kit={kitOf(game)} scale={1.5} />
                    <span className="flex min-w-0 flex-1 flex-col text-sm leading-tight">
                      <span className="truncate">{player.name}</span>
                      <span className="truncate text-xs">
                        <span className={RARITY_TEXT[player.rarity]}>{RARITY_LABEL[player.rarity]}</span>
                        <span className="text-muted">{` · ${player.position} · ${player.rating}${owned.has(player.id) ? ' · copy' : ''}`}</span>
                      </span>
                    </span>
                  </>
                )
              : null}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Player offers, bought with coins or tokens: today's offer, a position offer and the Pro offer. They are not packs:
 * each shows the three players it holds before it is bought, and the buy names them, so the server sells only what the
 * player saw. The surprise is in the packs the club earns (the shelf, the daily pack, Star packs).
 */
export function BoughtPacks({ game, disabled, onBuy }: { game: GameResponse, disabled: boolean, onBuy: BoughtPackBuy }) {
  const config = useGameConfig()
  const { data: catalogue } = useCatalogue()
  const [position, setPosition] = useState<Position>('FWD')
  const { state } = game.club
  // The day and offer come from the same response as the club, so the buy names what this screen shows.
  const today = dayIndex(game.now, config)
  const offer = (kind: OfferKind, chosen?: Position) => (catalogue ? packOffer(game.club.id, state, kind, today, catalogue, config, chosen) : null)
  const ids = (players: Player[] | null) => players?.map(player => player.id) ?? []
  const extra = offer('buy')
  const positioned = offer('arcade', position)
  const pro = offer('pro')
  const boughtLeft = config.shelf.extraPacksPerDay - usedToday(state.extraPacks, today)
  const prosLeft = config.market.proPack.perDay - usedToday(state.proPacks, today)
  const positionLabel = POSITIONS.find(entry => entry.position === position)?.label.toLowerCase()
  const coinPrice = (coins: number) => coins.toLocaleString('en-GB')

  return (
    <>
      <div className="flex flex-col gap-0.5 pt-1">
        <span className="pp-label">Player offers</span>
        <span className="text-sm text-muted">Pick who to sign: you see all three players before you pay.</span>
      </div>
      <section className="grid grid-cols-2 gap-2.5" aria-label="Player offers">
        <div className="flex flex-col items-center gap-1 bg-base-100 p-3 text-center shadow-[inset_0_0_0_2px_var(--color-slate)]">
          <div className="text-lg font-bold">Today's offer</div>
          <div className="text-sm text-muted">{boughtLeft > 0 ? `${boughtLeft} left today` : 'None left today. Back tomorrow.'}</div>
          {boughtLeft > 0 ? <OfferPlayers game={game} players={extra} label="In today's offer" /> : null}
          <button
            type="button"
            className="btn btn-outline mt-auto h-11 w-full gap-1.5"
            aria-label={`Sign these three for ${coinPrice(config.shelf.extraPackCoins)} coins`}
            disabled={disabled || !extra || boughtLeft < 1 || state.coins < config.shelf.extraPackCoins}
            onClick={() => onBuy('buy', ids(extra))}
          >
            <Icon path="icons/currency_coin.png" />
            {coinPrice(config.shelf.extraPackCoins)}
          </button>
        </div>
        <div className="flex flex-col items-center gap-1 bg-base-100 p-3 text-center shadow-[inset_0_0_0_2px_var(--color-slate)]">
          <div className="text-lg font-bold">By position</div>
          <div role="radiogroup" aria-label="Offer position" className="grid w-full grid-cols-2 gap-1">
            {POSITIONS.map(entry => (
              <button
                key={entry.position}
                type="button"
                role="radio"
                aria-checked={position === entry.position}
                aria-label={entry.label}
                className={`min-h-11 text-sm font-bold ${position === entry.position ? 'bg-raised text-primary shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'bg-base-200 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}
                onClick={() => setPosition(entry.position)}
              >
                {entry.position}
              </button>
            ))}
          </div>
          <OfferPlayers game={game} players={positioned} label={`Three ${positionLabel}s`} />
          <button
            type="button"
            className="btn btn-outline mt-auto h-11 w-full gap-1.5"
            aria-label={`Sign these three ${positionLabel}s for ${config.cabinets.arcadePackTokens} tokens`}
            disabled={disabled || !positioned || state.tokens < config.cabinets.arcadePackTokens}
            onClick={() => onBuy('arcade', ids(positioned), position)}
          >
            <Icon path="icons/currency_token.png" />
            {config.cabinets.arcadePackTokens}
          </button>
        </div>
      </section>
      <span className="-mt-1 text-center text-sm text-muted">{`You have ${state.tokens} tokens. Win more in the arcade.`}</span>

      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Pro offer">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-lg font-bold">Pro offer</div>
            <div className="text-sm text-muted">{prosLeft > 0 ? `One Pro or better · ${prosLeft} left today` : 'None left today. Back tomorrow.'}</div>
          </div>
          <button
            type="button"
            className="btn btn-outline h-11 w-28 shrink-0 gap-1.5"
            aria-label={`Sign the Pro offer for ${coinPrice(config.market.proPack.coins)} coins`}
            disabled={disabled || !pro || prosLeft < 1 || state.coins < config.market.proPack.coins}
            onClick={() => onBuy('pro', ids(pro))}
          >
            <Icon path="icons/currency_coin.png" />
            {coinPrice(config.market.proPack.coins)}
          </button>
        </div>
        {prosLeft > 0 ? <OfferPlayers game={game} players={pro} label="In the Pro offer" /> : null}
      </section>
    </>
  )
}
