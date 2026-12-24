import type { ReactNode } from 'react'
import type { SquadCard } from '../../lib/club'
import { teamName } from '@ld/pixel-pitch-core'
import { RARITY_LABEL, RARITY_TEXT } from '../../lib/packs'
import { mergeProgress } from '../../lib/squad'
import { useGameConfig } from '../../queries/use-game'
import { PlayerSprite } from '../sprites'
import { NationFlag } from './Chemistry'

/** Filled stars for the card's star level, empty ones up to the top: ★★☆☆☆. */
export function StarPips({ stars, max }: { stars: number, max: number }) {
  return (
    <span className="tracking-tight text-warning" aria-label={`${stars} of ${max} stars`}>
      {'★'.repeat(stars)}
      <span className="text-slate-light">{'☆'.repeat(Math.max(0, max - stars))}</span>
    </span>
  )
}

/**
 * One footballer in the squad: who they are, their rarity, their stars and how close the next one is (spare copies
 * banked against copies needed), and their rating in a fixed column so every row lines up. A starter has a START tag
 * on the sprite, a locked player a lock. In select mode a tick box leads the row; starters and locked players cannot be
 * ticked. Compact rows drop the second and third lines, for a big squad. Other lists of the club's own players (the
 * Training Ground's) use the same row: `note` takes the place of the copies line and `aside` of the rating column.
 */
export function SquadRow({ entry, kit, starter, locked = false, fresh, trainable, compact = false, selecting, selected, onPress, label, disabled = false, note, aside, hint }: {
  entry: SquadCard
  kit: readonly [string, string]
  starter: boolean
  locked?: boolean
  compact?: boolean
  fresh: boolean
  trainable: boolean
  selecting: boolean
  selected: boolean
  onPress: () => void
  /** The row's `data-hint`: where a hint points (the first player who can train, or merge). */
  hint?: string
  /** The row's accessible name, when its text alone would not say what pressing it does. */
  label?: string
  disabled?: boolean
  note?: ReactNode
  aside?: ReactNode
}) {
  const config = useGameConfig()
  const { player, card, fielded } = entry
  const progress = mergeProgress(entry, config)
  const blocked = selecting && (starter || locked)
  // One tag beside the name, the most useful one: with two, a small phone has no room left for the name.
  const tag = progress.ready && !progress.top
    ? { text: 'MERGE', tone: 'badge-success' }
    : fresh
      ? { text: 'NEW', tone: 'badge-secondary' }
      : progress.short === 1 && card.copies > 0 ? { text: '1 TO MERGE', tone: 'badge-warning' } : null
  return (
    <button
      type="button"
      className={`grid w-full ${aside ? 'grid-cols-[auto_auto_1fr_auto]' : 'grid-cols-[auto_auto_1fr_3rem]'} items-center gap-2.5 px-3 text-left ${compact ? 'min-h-11 py-0.5' : 'min-h-16 py-1.5'} ${selected ? 'bg-raised shadow-[inset_0_0_0_3px_var(--color-primary)]' : progress.ready && !progress.top ? 'bg-base-100 shadow-[inset_0_0_0_3px_var(--color-success)]' : 'bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]'} ${blocked || disabled ? 'opacity-50' : ''}`}
      aria-pressed={selecting ? selected : undefined}
      aria-label={label}
      disabled={blocked || disabled}
      data-hint={hint}
      onClick={onPress}
    >
      {selecting
        ? <span className={`flex h-6 w-6 items-center justify-center border-2 ${selected ? 'border-primary bg-primary text-primary-content' : 'border-slate-light'}`} aria-hidden="true">{selected ? '✓' : ''}</span>
        : <span className="w-0" aria-hidden="true" />}
      <span className="relative">
        <PlayerSprite player={player} kit={kit} scale={compact ? 1 : 2} shirt={entry.shirt} />
        {starter ? <span className="absolute -top-1.5 -left-1.5 bg-primary px-0.5 text-xs leading-4 font-bold text-primary-content">START</span> : null}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 leading-tight">
        <span className="flex min-w-0 items-center gap-1.5">
          <NationFlag nation={player.nation} />
          <span className="truncate">{player.name}</span>
          {tag ? <span className={`badge badge-sm shrink-0 ${tag.tone}`}>{tag.text}</span> : null}
          {locked ? <span className="badge badge-sm shrink-0">LOCKED</span> : null}
          {compact ? <span className="shrink-0 text-sm text-muted">{player.position}</span> : null}
          {compact && !progress.top && !progress.ready && card.copies > 0 ? <span className="shrink-0 text-sm text-muted tabular-nums" aria-label={`${progress.have} of ${progress.need} copies`}>{`${progress.have}/${progress.need}`}</span> : null}
        </span>
        {compact
          ? null
          : (
              <>
                <span className="truncate text-sm">
                  <span className="text-muted">{`${player.position}${player.altPosition ? `/${player.altPosition}` : ''} · `}</span>
                  <span className={RARITY_TEXT[player.rarity]}>{RARITY_LABEL[player.rarity]}</span>
                  {player.team ? <span className="text-warning">{` · ${teamName(player.team)}`}</span> : null}
                </span>
                <span className="flex items-center gap-1.5 text-sm">
                  <StarPips stars={card.stars} max={config.cards.maxStars} />
                  {fielded.skill ? <span className="truncate text-warning">{`${config.skills.defs[fielded.skill.id].name} ${fielded.skill.level}`}</span> : null}
                  {note ?? (progress.top
                    ? <span className="text-muted">top</span>
                    : progress.ready
                      ? <span className="font-bold text-success">Ready to merge</span>
                      : <span className="whitespace-nowrap text-muted tabular-nums">{`${progress.have}/${progress.need} copies`}</span>)}
                </span>
              </>
            )}
      </span>
      {aside ?? (
        <span className="flex flex-col items-end">
          <span className="text-xl font-bold text-primary tabular-nums">{fielded.rating}</span>
          {trainable ? <span className="text-xs text-success" aria-label="Can train">▲ train</span> : null}
        </span>
      )}
    </button>
  )
}
