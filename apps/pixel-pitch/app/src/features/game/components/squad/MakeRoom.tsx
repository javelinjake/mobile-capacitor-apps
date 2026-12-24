import type { GameResponse } from '@ld/pixel-pitch-core'
import { sellValue } from '@ld/pixel-pitch-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useMemo, useState } from 'react'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf, squadCards } from '../../lib/club'
import { canTrainNow, pickUnder, sellSummary, sellWarnings } from '../../lib/squad'
import { useGameAction } from '../../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { MergeFirst } from './MergeFirst'
import { SquadRow } from './SquadRow'

const QUICK_PICKS = [60, 70, 80]

/**
 * Making room on the bench without leaving the screen (a full pack, say): the bench players, weakest first, to tick
 * and sell in one go, with quick picks that never take a player with copies banked. A quick pick shows only the players
 * it picked, so one can be unticked without scrolling. Players ready to merge are offered a merge first. Starters are
 * not listed. Selling asks first, as on the squad screen.
 */
export function MakeRoom({ game, onDone }: { game: GameResponse, onDone: () => void }) {
  const config = useGameConfig()
  const toast = useToast()
  const { lookup } = useCatalogue()
  const { state } = game.club
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set())
  const [note, setNote] = useState<string | null>(null)
  // The players a quick pick chose: the list shows only these (ticked or not) until "Show everyone".
  const [only, setOnly] = useState<ReadonlySet<string> | null>(null)
  const [merging, setMerging] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const sellMany = useGameAction((cardIds: string[]) => gameApi.sellMany(cardIds))
  const squad = useMemo(() => squadCards(game, lookup, config), [game, lookup, config])
  const bench = squad.filter(entry => !state.lineup.includes(entry.card.id)).sort((a, b) => a.fielded.rating - b.fielded.rating)
  const picked = bench.filter(entry => selected.has(entry.card.id))
  const total = picked.reduce((sum, entry) => sum + sellValue(entry.card, entry.player, config), 0)
  const listed = only ? bench.filter(entry => only.has(entry.card.id)) : bench
  const warnings = sellWarnings(picked, config)

  const toggle = (cardId: string) => setSelected((current) => {
    const next = new Set(current)
    if (next.has(cardId))
      next.delete(cardId)
    else
      next.add(cardId)
    return next
  })

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
        <span className="pr-1 text-sm text-muted">Pick</span>
        {QUICK_PICKS.map(below => (
          <button
            key={below}
            type="button"
            className="min-h-11 bg-base-100 px-3 text-sm font-semibold shadow-[inset_0_0_0_2px_var(--color-slate)]"
            onClick={() => {
              const pick = pickUnder(bench, below, state.lineup, state.locked)
              setSelected(new Set(pick.ids))
              setOnly(pick.ids.length > 0 ? new Set(pick.ids) : null)
              setNote(pick.kept > 0 ? `Left out ${pick.kept} with spare copies banked.` : pick.ids.length === 0 ? `Nobody under ${below}.` : null)
            }}
          >
            {`Under ${below}`}
          </button>
        ))}
      </div>
      {note ? <span className="text-sm text-muted" role="status">{note}</span> : null}
      {only
        ? (
            <div className="flex items-center gap-2 bg-raised px-2 py-1.5">
              <span className="flex-1 pl-1 text-sm">{`Showing the ${only.size} picked. Untick any to keep.`}</span>
              <button type="button" className="btn btn-ghost btn-sm min-h-11" onClick={() => setOnly(null)}>Show everyone</button>
            </div>
          )
        : null}
      <MergeFirst
        ready={warnings.ready}
        onKeep={ids => setSelected(current => new Set([...current].filter(id => !ids.includes(id))))}
        onBusy={setMerging}
      />
      <ul className="flex flex-col gap-1.5" aria-label="Bench players">
        {listed.map(entry => (
          <li key={entry.card.id}>
            <SquadRow entry={entry} kit={kitOf(game)} starter={false} fresh={false} trainable={canTrainNow(entry, state.coins, config)} selecting selected={selected.has(entry.card.id)} onPress={() => toggle(entry.card.id)} />
          </li>
        ))}
      </ul>
      {warnings.nearly.length > 0
        ? <span className="text-sm text-warning">{`${warnings.nearly.map(entry => entry.player.name).slice(0, 3).join(', ')}${warnings.nearly.length > 3 ? ` and ${warnings.nearly.length - 3} more` : ''} ${warnings.nearly.length === 1 ? 'is' : 'are'} one copy from the next star.`}</span>
        : null}
      <span className="text-sm text-muted">Sold players stay collected in your album.</span>
      <button
        type="button"
        data-sound="sell"
        className="btn btn-error sticky bottom-0 min-h-12"
        disabled={picked.length === 0 || sellMany.isPending || merging}
        onClick={() => setConfirming(true)}
      >
        {picked.length === 0 ? 'Tick players to sell' : `Sell ${picked.length} for ${total.toLocaleString('en-GB')} coins`}
      </button>
      <ConfirmDialog
        open={confirming}
        title={`Sell ${picked.length} ${picked.length === 1 ? 'player' : 'players'}?`}
        body={sellSummary(picked, total, config)}
        confirmLabel={`Sell for ${total.toLocaleString('en-GB')}`}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          sellMany.mutate(picked.map(entry => entry.card.id), {
            onSuccess: () => {
              toast.push(`Sold ${picked.length} for ${total.toLocaleString('en-GB')} coins`, 'success')
              onDone()
            },
            onError: error => toast.push(formatError(error), 'error'),
          })
        }}
      />
    </div>
  )
}
