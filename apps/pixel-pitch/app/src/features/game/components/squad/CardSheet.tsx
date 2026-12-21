import type { GameResponse, ShirtId } from '@ld/pixel-pitch-core'
import type { SquadCard } from '../../lib/club'
import { activeSkills, describeSkill, FORMATIONS, MAX_RATING, nextStarGain, requestsOpen, sellValue, skillLevel, skillOf, toFielded, trainingCost } from '@ld/pixel-pitch-core'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { kitOf } from '../../lib/club'
import { RARITY_LABEL, RARITY_TEXT } from '../../lib/packs'
import { mergeProgress, needsConfirm } from '../../lib/squad'
import { useGameConfig } from '../../queries/use-game'
import { PlayerSprite } from '../sprites'
import { SubTabs } from '../SubTabs'
import { PlayerCareer } from './PlayerCareer'
import { PlayerLegacy } from './PlayerLegacy'
import { PlayerLinks } from './PlayerLinks'
import { StarPips } from './SquadRow'

const SHEET_TABS = [
  { value: 'player', label: 'Player' },
  { value: 'career', label: 'Career' },
  { value: 'legacy', label: 'Legacy' },
] as const
type SheetTab = (typeof SHEET_TABS)[number]['value']

function Line({ label, value, tone }: { label: string, value: string, tone?: string }) {
  return (
    <li className="flex items-baseline justify-between border-t-2 border-slate py-1 first:border-t-0">
      <span className="text-muted">{label}</span>
      <span className={`tabular-nums ${tone ?? ''}`}>{value}</span>
    </li>
  )
}

/**
 * Everything about one player, in the bottom sheet: how the rating is made (base, stars, training, never past 99),
 * how close the next star is and the button to merge, training with a clear reason when it cannot, and selling, with
 * a second look for anything worth keeping.
 */
export function CardSheet({ entry, game, squad, busy, onTrain, onSell, onMerge, onLock, onShirt }: { entry: SquadCard, game: GameResponse, squad: readonly SquadCard[], busy: boolean, onTrain: (pay: 'coins' | 'tokens') => void, onSell: () => void, onMerge: () => void, onLock: (locked: boolean) => void, onShirt: (shirt: ShirtId | null) => void }) {
  const config = useGameConfig()
  const [tab, setTab] = useState<SheetTab>('player')
  const career = game.club.state.careers[entry.card.playerId]
  const [confirming, setConfirming] = useState(false)
  const { card, player, fielded } = entry
  const { state } = game.club
  const cost = trainingCost(card, player, config)
  const short = 'cost' in cost ? Math.max(0, cost.cost - state.coins) : 0
  const inLineup = state.lineup.includes(card.id)
  const locked = state.locked.includes(card.id)
  const inCup = Boolean(state.allComers?.lineup.includes(card.id))
  const slot = state.lineup.indexOf(card.id)
  const progress = mergeProgress(entry, config)
  const value = sellValue(card, player, config)
  const skill = skillOf(player, config)
  const level = skillLevel(card.stars, config)
  const selected = activeSkills(state.lineup.map(id => squad.find(item => item.card.id === id)?.fielded ?? null), config).find(item => item.id === skill)
  const status = !inLineup ? 'On the bench · inactive' : selected?.slot !== slot ? 'Inactive · another starter supplies this skill' : skill === 'bigGame' ? 'Selected · applies in big matches only' : 'Selected for this line-up'
  const gain = nextStarGain(card, player, config)
  const fromStars = (card.stars - 1) * config.cards.mergeBonus
  const cap = config.cards.trainingCap[player.rarity]
  // What one more star would do to the rating: +6, or nothing for a player already at the top.
  const merged = progress.top ? fielded.rating : toFielded({ ...card, stars: card.stars + 1 }, player, config).rating

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <PlayerSprite player={player} kit={kitOf(game)} scale={4} shirt={entry.shirt} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span>
            {`${player.position}${player.altPosition ? `/${player.altPosition}` : ''} · `}
            <span className={RARITY_TEXT[player.rarity]}>{RARITY_LABEL[player.rarity]}</span>
          </span>
          <StarPips stars={card.stars} max={config.cards.maxStars} />
        </div>
        <span className="text-4xl font-bold text-primary tabular-nums">{fielded.rating}</span>
      </div>

      {config.matchday.switches.careers ? <SubTabs tabs={SHEET_TABS} value={tab} onChange={setTab} label={`${entry.player.name}`} /> : null}
      {tab === 'career' ? <PlayerCareer career={career} position={player.position} /> : null}
      {tab === 'legacy' ? <PlayerLegacy card={card} player={player} career={career} kit={kitOf(game)} busy={busy} onShirt={onShirt} /> : null}
      {tab === 'player' && (
        <>
          <PlayerLinks entry={entry} game={game} squad={squad} role={slot >= 0 ? FORMATIONS[state.formation].roles[slot] : null} />

          <ul className="bg-base-200 px-3 py-1" aria-label="How the rating is made">
            <Line label="Base rating" value={String(player.rating)} />
            <Line label={`Stars (+${config.cards.mergeBonus} each above one)`} value={`+${fromStars}`} />
            <Line label={`Training (${card.trained} of ${cap})`} value={`+${card.trained}`} />
            <Line label={`Rating (top is ${MAX_RATING})`} value={String(fielded.rating)} tone="font-bold text-primary" />
          </ul>

          <section className={`flex flex-col gap-1 p-3 ${level > 0 ? 'bg-raised shadow-[inset_0_0_0_2px_var(--color-warning)]' : 'bg-base-200'}`} aria-label="Skill">
            <div className="flex items-baseline justify-between gap-2">
              <span className={`font-bold ${level > 0 ? 'text-warning' : 'text-muted'}`}>{config.skills.defs[skill].name}</span>
              <span className="text-sm tabular-nums">{level > 0 ? `Level ${level} of 3` : `Unlocks at ${'★'.repeat(config.skills.unlockStars)}`}</span>
            </div>
            {level > 0 && <span className="text-sm">{status}</span>}
            <span className={level > 0 ? '' : 'text-muted'}>{describeSkill(skill, Math.max(1, level), config)}</span>
            {requestsOpen(state, config) && (
              <Link className="btn btn-ghost min-h-12" to={`/transfers?request=skill&target=${skill}`}>
                Find players with
                {' '}
                {config.skills.defs[skill].name}
              </Link>
            )}
            {gain?.skill ? <span className="text-sm text-success">{gain.skill.from === 0 ? `Next star unlocks it.` : `Next star: level ${gain.skill.to}, ${describeSkill(skill, gain.skill.to, config).toLowerCase()}.`}</span> : null}
          </section>

          <section className="flex flex-col gap-1.5" aria-label="Merging">
            {progress.top
              ? <span className="text-muted">Top star level. Spare copies still add to what this player sells for.</span>
              : (
                  <>
                    <div className="flex items-baseline justify-between">
                      <span>{`Spare copies for ${'★'.repeat(card.stars + 1)}`}</span>
                      <span className="tabular-nums">{`${Math.min(progress.have, progress.need)} of ${progress.need}`}</span>
                    </div>
                    <div className="h-2 bg-base-200" aria-hidden="true">
                      <div className="h-2 bg-success" style={{ width: `${Math.min(1, progress.have / progress.need) * 100}%` }} />
                    </div>
                    <button type="button" data-sound="none" data-hint="merge-confirm" className="btn btn-accent min-h-11" disabled={busy || !progress.ready} onClick={onMerge}>
                      {progress.ready
                        ? `Merge into ${'★'.repeat(card.stars + 1)} · ${merged > fielded.rating ? `${fielded.rating} → ${merged}` : gain?.skill ? (gain.skill.from === 0 ? `unlocks ${config.skills.defs[skill].name}` : `${config.skills.defs[skill].name} level ${gain.skill.to}`) : `rating stays at ${fielded.rating}`}`
                        : `${progress.need - progress.have} more ${progress.need - progress.have === 1 ? 'copy' : 'copies'} to merge`}
                    </button>
                    {!progress.ready && requestsOpen(game.club.state, config)
                      ? <Link className="btn btn-ghost btn-sm min-h-11" to={`/transfers?request=duplicate&target=${card.playerId}`}>Request another copy</Link>
                      : null}
                    <span className="text-sm text-muted">{merged > fielded.rating ? `Each star adds ${config.cards.mergeBonus} rating, up to ${MAX_RATING}. Signing this player again adds a copy here; it never takes a bench place.` : gain?.skill ? `Already at ${MAX_RATING}: the next star adds no rating, but ${gain.skill.from === 0 ? 'unlocks' : 'levels up'} ${config.skills.defs[skill].name}.` : `Already at ${MAX_RATING}: a star adds no rating, but spare copies still add to the sell value.`}</span>
                  </>
                )}
          </section>

          {'blocked' in cost
            ? <button type="button" className="btn btn-primary min-h-11" disabled>{cost.blocked === 'max-rating' ? `Top rating: ${MAX_RATING}` : 'Fully trained'}</button>
            : (
                <div className="flex flex-col gap-1" aria-label="Train">
                  <span className="text-sm text-muted">Train +1 rating: pay in coins or arcade tokens.</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" data-hint="train-confirm" className="btn btn-primary min-h-11" aria-label={`Train with ${cost.cost.toLocaleString('en-GB')} coins`} disabled={busy || short > 0} onClick={() => onTrain('coins')}>
                      {short > 0 ? `${short.toLocaleString('en-GB')} coins short` : `${cost.cost.toLocaleString('en-GB')} coins`}
                    </button>
                    <button type="button" className="btn btn-accent min-h-11" aria-label={`Train with ${cost.tokens.toLocaleString('en-GB')} tokens`} disabled={busy || state.tokens < cost.tokens} onClick={() => onTrain('tokens')}>
                      {state.tokens < cost.tokens ? `${(cost.tokens - state.tokens).toLocaleString('en-GB')} tokens short` : `${cost.tokens.toLocaleString('en-GB')} tokens`}
                    </button>
                  </div>
                </div>
              )}

          <button type="button" className="btn btn-outline min-h-11" aria-pressed={locked} disabled={busy} onClick={() => onLock(!locked)}>
            {locked ? 'Locked: never sold. Tap to unlock' : 'Lock: never sell this player'}
          </button>
          <button type="button" data-sound={needsConfirm(entry) ? undefined : 'sell'} className="btn btn-outline btn-error min-h-11" disabled={busy || inLineup || locked || inCup} onClick={() => (needsConfirm(entry) ? setConfirming(true) : onSell())}>
            {inLineup ? 'Starting: take them out of the lineup to sell' : locked ? 'Locked: unlock to sell' : inCup ? 'In your All-Comers Cup line-up' : `Sell for ${value.toLocaleString('en-GB')} coins`}
          </button>
          <ConfirmDialog
            open={confirming}
            title={`Sell ${player.name}?`}
            body={`${RARITY_LABEL[player.rarity]}, ${'★'.repeat(card.stars)}${card.copies > 0 ? `, with ${card.copies} spare ${card.copies === 1 ? 'copy' : 'copies'}` : ''}. You get ${value.toLocaleString('en-GB')} coins, and the player is gone for good.`}
            confirmLabel={`Sell for ${value.toLocaleString('en-GB')}`}
            onCancel={() => setConfirming(false)}
            onConfirm={() => {
              setConfirming(false)
              onSell()
            }}
          />
        </>
      )}
    </div>
  )
}
