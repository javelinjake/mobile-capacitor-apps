import type { GameResponse, Player } from '@ld/pixel-pitch-core'
import { describeSkill, MAX_RATING, mergeNeed, skillOf, teamName, toFielded } from '@ld/pixel-pitch-core'
import { useMemo } from 'react'
import { nationName } from '../../lib/chemistry'
import { kitOf } from '../../lib/club'
import { RARITY_LABEL, RARITY_TEXT } from '../../lib/packs'
import { signingFit } from '../../lib/signing-fit'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { PlayerCard } from '../PlayerCard'
import { NationFlag } from '../squad/Chemistry'

function Line({ label, value, tone }: { label: string, value: string, tone?: string }) {
  return (
    <li className="flex items-baseline justify-between gap-3 border-t-2 border-slate py-1 first:border-t-0">
      <span className="text-muted">{label}</span>
      <span className={`text-right ${tone ?? ''}`}>{value}</span>
    </li>
  )
}

/**
 * A player on the transfer list, before buying: who they are, their skill, and what they would do for this club. A
 * copy of a player the club has goes towards the next star; a new player is measured against the lineup.
 */
export function TransferPlayerSheet({ player, game }: { player: Player, game: GameResponse }) {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const card = game.cards.find(entry => entry.playerId === player.id) ?? null
  const skill = skillOf(player, config)

  // What signing them does: a copy towards the next star, or where they would come into the lineup.
  const verdict = useMemo(() => signingFit(player, game, lookup, config), [player, game, lookup, config])

  const ownedRating = card ? toFielded(card, player, config).rating : null
  const need = card ? mergeNeed(card, config) : null

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <PlayerCard player={player} rating={player.rating} kit={kitOf(game)} scale={2} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span>
            {`${player.position}${player.altPosition ? `/${player.altPosition}` : ''} · `}
            <span className={RARITY_TEXT[player.rarity]}>{RARITY_LABEL[player.rarity]}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <NationFlag nation={player.nation} />
            {nationName(player.nation)}
          </span>
          {player.team ? <span className="text-sm text-muted">{`Album: ${teamName(player.team)}`}</span> : null}
        </div>
      </div>

      <span className={verdict.good ? 'text-success' : 'text-muted'}>{verdict.text}</span>

      <ul className="bg-base-200 px-3 py-1" aria-label="Ratings">
        <Line label="Base rating (one star)" value={String(player.rating)} tone="font-bold text-primary tabular-nums" />
        {ownedRating !== null && card ? <Line label={`Yours now (${'★'.repeat(card.stars)})`} value={String(ownedRating)} tone="tabular-nums" /> : null}
        {card && need ? <Line label={`Spare copies for ${'★'.repeat(card.stars + 1)}`} value={need.have >= need.need ? `${need.have} of ${need.need}, ready` : `${need.have} of ${need.need}, ${need.need - need.have} to go`} tone="tabular-nums" /> : null}
        <Line label="Training up to" value={`+${config.cards.trainingCap[player.rarity]}`} tone="tabular-nums" />
        <Line label={`Each star above one (top ${MAX_RATING})`} value={`+${config.cards.mergeBonus}`} tone="tabular-nums" />
      </ul>

      <section className="flex flex-col gap-1 bg-base-200 p-3" aria-label="Skill">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-bold text-warning">{config.skills.defs[skill].name}</span>
          <span className="text-sm text-muted">{`Unlocks at ${'★'.repeat(config.skills.unlockStars)}`}</span>
        </div>
        <span>{describeSkill(skill, 1, config)}</span>
      </section>
    </div>
  )
}
