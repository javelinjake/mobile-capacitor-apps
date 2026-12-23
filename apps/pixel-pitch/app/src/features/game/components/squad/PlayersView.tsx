import type { GameResponse } from '@ld/pixel-pitch-core'
import type { SquadCard } from '../../lib/club'
import type { SquadFilter, SquadFilters, SquadSort } from '../../lib/squad'
import { BottomSheet } from '@ld/mobile-ui'
import { benchCount, benchLimit, sellValue } from '@ld/pixel-pitch-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ICONS, PixelIcon } from '@/components/layout/GameChrome'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { nationName } from '../../lib/chemistry'
import { kitOf } from '../../lib/club'
import { activeFilters, canTrainNow, filtersFor, filterSquad, mergeProgress, pickUnder, sellSummary, sellWarnings, SORTS, sortSquad } from '../../lib/squad'
import { useGameAction } from '../../mutations/use-game-action'
import { useGameConfig } from '../../queries/use-game'
import { BenchBuyButton } from './BenchBuyButton'
import { chip } from './chip'
import { FilterSheet } from './FilterSheet'
import { MergeFirst } from './MergeFirst'
import { SquadHelp } from './SquadHelp'
import { SquadRow } from './SquadRow'

const QUICK_PICKS = [60, 70, 80]
/** Rows drawn at first and added each time the end of the list comes into view, so a big squad opens quickly. */
const CHUNK = 40

/**
 * The squad as a management page: how full the bench is, every footballer once with their stars and how close the next
 * one is, a search, one Filter sheet with what is on shown above the list, a sort, compact rows for a big squad, and a
 * select mode to sell many at once (quick picks for everyone under a rating, never a starter, a locked player or one
 * with copies banked).
 */
export function PlayersView({ game, squad, unseen, initialFilter, onOpen, onBack }: { game: GameResponse, squad: SquadCard[], unseen: ReadonlySet<string>, initialFilter: SquadFilter, onOpen: (cardId: string) => void, onBack: () => void }) {
  const config = useGameConfig()
  const toast = useToast()
  const { state } = game.club
  const kit = kitOf(game)
  const [sort, setSort] = useState<SquadSort>('rating')
  const [filters, setFilters] = useState<SquadFilters>(() => filtersFor(initialFilter))
  const [filtering, setFiltering] = useState(false)
  const [compact, setCompact] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set())
  // A merge from the sale is running: selling waits for it.
  const [merging, setMerging] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  // The players a quick pick chose: the list shows only these (ticked or not) until "Show everyone".
  const [only, setOnly] = useState<ReadonlySet<string> | null>(null)
  const sellMany = useGameAction((cardIds: string[]) => gameApi.sellMany(cardIds))

  const order = useMemo(() => new Map(game.cards.map((card, at) => [card.id, at])), [game.cards])
  const filtered = sortSquad(filterSquad(squad, filters, state.coins, config, state.locked, state.allComers?.lineup), sort, order, config)
  const shown = selecting && only ? filtered.filter(entry => only.has(entry.card.id)) : filtered
  // Where a hint to train or merge points: the first player on the list who can.
  const firstTrainable = selecting ? undefined : shown.find(entry => canTrainNow(entry, state.coins, config))?.card.id
  const firstMergeable = selecting ? undefined : shown.find(entry => mergeProgress(entry, config).ready)?.card.id
  const on = activeFilters(filters, nationName)
  const nations = [...new Set(squad.map(entry => entry.player.nation))].sort((a, b) => a - b)
  const used = benchCount(game.cards, state.lineup)
  const room = benchLimit(state, config)
  const starters = state.lineup.filter(id => id !== null).length
  const picked = squad.filter(entry => selected.has(entry.card.id))
  const total = picked.reduce((sum, entry) => sum + sellValue(entry.card, entry.player, config), 0)
  const warnings = sellWarnings(picked, config)
  // Players with the copies for their next star: said at the top, so nobody has to find the filter to see them.
  const mergeable = squad.filter(entry => mergeProgress(entry, config).ready).length

  // A new search, filter or sort starts with one chunk again.
  const filtersKey = JSON.stringify([filters, sort, only ? [...only] : null])
  const [drawn, setDrawn] = useState({ key: filtersKey, limit: CHUNK })
  const limit = drawn.key === filtersKey ? drawn.limit : CHUNK
  // More rows as the end of what is drawn comes into view.
  const end = useRef<HTMLLIElement>(null)
  useEffect(() => {
    const sentinel = end.current
    if (!sentinel || limit >= shown.length)
      return
    const watch = new IntersectionObserver(([seen]) => {
      if (seen?.isIntersecting)
        setDrawn({ key: filtersKey, limit: limit + CHUNK })
    }, { rootMargin: '400px' })
    watch.observe(sentinel)
    return () => watch.disconnect()
  }, [limit, shown.length, filtersKey])

  const toggle = (cardId: string) => setSelected((current) => {
    const next = new Set(current)
    if (next.has(cardId))
      next.delete(cardId)
    else
      next.add(cardId)
    return next
  })
  const quickPick = (below: number) => {
    const pick = pickUnder(squad, below, state.lineup, [...state.locked, ...(state.allComers?.lineup ?? []).filter((id): id is string => id !== null)])
    setSelected(new Set(pick.ids))
    setOnly(pick.ids.length > 0 ? new Set(pick.ids) : null)
    setNote(pick.kept > 0 ? `Left out ${pick.kept} with spare copies banked. Show everyone to add one.` : pick.ids.length === 0 ? `No bench player under ${below}.` : null)
  }
  const stopSelecting = () => {
    setSelecting(false)
    setSelected(new Set())
    setNote(null)
    setOnly(null)
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <button type="button" data-sound="back" className="btn btn-outline btn-sm min-h-11" onClick={onBack}>‹ Line-up</button>
        <h2 className="flex-1">{`Players (${squad.length})`}</h2>
        <button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center bg-raised text-muted" aria-label="How the squad works" onClick={() => setHelpOpen(true)}>
          <PixelIcon d={ICONS.info.d} viewBox={ICONS.info.viewBox} size={20} />
        </button>
      </div>

      {mergeable > 0 && filters.show !== 'merge' && !selecting
        ? (
            <section className="flex items-center gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-success)]" aria-label="Ready to merge">
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-success">{`${mergeable} ${mergeable === 1 ? 'player' : 'players'} ready to merge`}</span>
                <span className="block text-sm text-muted">Free, and a star higher. Open a player to merge.</span>
              </span>
              <button type="button" className="btn btn-success btn-sm min-h-11 px-4" onClick={() => setFilters(filtersFor('merge'))}>Show</button>
            </section>
          )
        : null}

      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Bench">
        <div className="flex items-baseline justify-between">
          <span className="pp-label">Bench</span>
          <span className={`font-bold tabular-nums ${used >= room ? 'text-error' : 'text-primary'}`}>{`${used} / ${room}`}</span>
        </div>
        <div className="h-2.5 bg-base-200" role="meter" aria-label="Bench places used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={room}>
          <div className={`h-full ${used >= room ? 'bg-error' : 'bg-primary'}`} style={{ width: `${Math.min(1, used / Math.max(1, room)) * 100}%` }} />
        </div>
        <span className="text-sm text-muted">{`Your ${starters} starters do not count. A copy of a player you already have takes no place: it goes on their card.`}</span>
        <div className="flex flex-wrap items-center gap-2">
          {room - used < config.shelf.playersPerPack ? <BenchBuyButton game={game} /> : null}
          <Link to="/album" className="btn btn-ghost btn-sm min-h-11">{`Album · ${state.album.collected.length} collected ›`}</Link>
        </div>
      </section>

      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <label className="input min-h-11 flex-1 bg-base-100">
            <span className="sr-only">Search by name</span>
            <input type="search" value={filters.search} placeholder="Search by name" onChange={event => setFilters({ ...filters, search: event.target.value })} />
          </label>
          <button type="button" className={chip(on.length > 0)} onClick={() => setFiltering(true)}>
            {on.length > 0 ? `Filter (${on.length})` : 'Filter'}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex flex-1 items-center gap-2 text-sm text-muted">
            <span>Sort</span>
            <select className="select min-h-11 flex-1 bg-base-100 text-base" value={sort} onChange={event => setSort(event.target.value as SquadSort)} aria-label="Sort by">
              {SORTS.map(entry => <option key={entry.value} value={entry.value}>{entry.label}</option>)}
            </select>
          </label>
          <button type="button" className={chip(compact)} aria-pressed={compact} onClick={() => setCompact(!compact)}>Compact</button>
        </div>
        {on.length > 0
          ? (
              <div className="flex flex-wrap items-center gap-1.5 bg-raised px-2 py-1.5" role="status" aria-label="Filters on">
                <span className="pl-1 text-sm">{`Showing ${shown.length}:`}</span>
                {on.map(entry => (
                  <button key={entry.key} type="button" className="flex min-h-11 items-center gap-1 bg-base-100 px-2 text-sm shadow-[inset_0_0_0_2px_var(--color-primary)]" aria-label={`Remove filter ${entry.label}`} onClick={() => setFilters({ ...filters, ...entry.clear })}>
                    {entry.label}
                    <span aria-hidden="true">✕</span>
                  </button>
                ))}
                <button type="button" className="btn btn-ghost btn-sm ml-auto min-h-11" onClick={() => setFilters(filtersFor('all'))}>Clear</button>
              </div>
            )
          : null}
        {selecting
          ? (
              <div className="flex flex-col gap-1.5" aria-label="Quick picks">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="pr-1 text-sm text-muted">Pick bench players</span>
                  {QUICK_PICKS.map(below => <button key={below} type="button" className={chip(false)} onClick={() => quickPick(below)}>{`Under ${below}`}</button>)}
                  <button type="button" className={chip(false)} onClick={() => setSelected(new Set())}>None</button>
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
                <MergeFirst ready={warnings.ready} onKeep={ids => setSelected(current => new Set([...current].filter(id => !ids.includes(id))))} onBusy={setMerging} />
              </div>
            )
          : <button type="button" className="btn btn-outline min-h-11" onClick={() => setSelecting(true)}>Select players to sell</button>}
      </div>

      <section className="flex flex-col gap-1.5" aria-label="Squad">
        {shown.length === 0
          ? <span className="py-4 text-center text-muted">{filters.show === 'train' ? 'Nobody you can afford to train right now.' : filters.show === 'merge' ? 'Nobody has enough spare copies to merge yet.' : filters.show === 'locked' ? 'Nobody is locked. Lock a player from their card.' : filters.show === 'cup' ? 'Nobody: enter the All-Comers Cup on the Leagues tab.' : filters.show === 'skilled' ? `Nobody has a skill yet. It unlocks at ${'★'.repeat(config.skills.unlockStars)}.` : 'Nobody here.'}</span>
          : null}
        <ul className={`flex flex-col ${compact ? 'gap-1' : 'gap-1.5'}`}>
          {shown.slice(0, limit).map(entry => (
            <li key={entry.card.id} className="[content-visibility:auto] [contain-intrinsic-size:auto_4rem]">
              <SquadRow
                entry={entry}
                kit={kit}
                starter={state.lineup.includes(entry.card.id)}
                locked={state.locked.includes(entry.card.id)}
                fresh={unseen.has(entry.card.id)}
                trainable={canTrainNow(entry, state.coins, config)}
                hint={entry.card.id === firstTrainable ? 'train-player' : entry.card.id === firstMergeable ? 'merge-player' : undefined}
                compact={compact}
                selecting={selecting}
                selected={selected.has(entry.card.id)}
                onPress={() => (selecting ? toggle(entry.card.id) : onOpen(entry.card.id))}
              />
            </li>
          ))}
          {limit < shown.length ? <li ref={end} className="py-3 text-center text-sm text-muted">{`${shown.length - limit} more…`}</li> : null}
        </ul>
      </section>

      {selecting
        ? (
            <div className="sticky bottom-0 z-10 -mx-4 flex gap-2 border-t-4 border-slate bg-chrome px-4 py-3" aria-label="Selling">
              <button type="button" className="btn btn-ghost min-h-12" onClick={stopSelecting}>Cancel</button>
              <button type="button" className="btn btn-error min-h-12 flex-1" disabled={picked.length === 0 || sellMany.isPending || merging} onClick={() => setConfirming(true)}>
                {picked.length === 0 ? 'Tick players to sell' : `Sell ${picked.length} for ${total.toLocaleString('en-GB')} coins`}
              </button>
            </div>
          )
        : null}

      <FilterSheet open={filtering} filters={filters} nations={nations} count={shown.length} onChange={setFilters} onClose={() => setFiltering(false)} />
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
              stopSelecting()
            },
            onError: error => toast.push(formatError(error), 'error'),
          })
        }}
      />
      <BottomSheet open={helpOpen} title="How the squad works" onClose={() => setHelpOpen(false)}>
        <SquadHelp />
      </BottomSheet>
    </>
  )
}
