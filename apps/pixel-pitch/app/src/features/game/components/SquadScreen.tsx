import type { FormationId, GameResponse, ShirtId } from '@ld/pixel-pitch-core'
import type { SquadFilter } from '../lib/squad'
import type { MergeOutcome } from './MergedPop'
import { BottomActions, BottomSheet } from '@ld/mobile-ui'
import { albumPower, autoPick, emptyCareer, FORMATION_IDS, FORMATIONS, matchOdds, matchWarmup, requestsOpen, sideOf } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useBestFormation } from '../lib/best-formation'
import { shortName } from '../lib/chemistry'
import { currentScore, kitOf, nextRival, rivalSide, squadCards, squadPool } from '../lib/club'
import { trackClashReply } from '../lib/crew-telemetry'
import { markCardsSeen, unseenCards } from '../lib/seen-cards'
import { placeIn } from '../lib/squad'
import { useGameAction } from '../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { MergedPop } from './MergedPop'
import { CardSheet } from './squad/CardSheet'
import { LineupPitch } from './squad/LineupPitch'
import { Matchup, WhyThisScore } from './squad/LineupStrength'
import { PlayersView } from './squad/PlayersView'
import { SavedSides } from './squad/SavedSides'
import { SidePicker } from './squad/SidePicker'
import { SlotPicker } from './squad/SlotPicker'

type Sheet = { kind: 'slot', slot: number } | { kind: 'card', cardId: string } | { kind: 'side' } | { kind: 'why' } | null
type View = 'lineup' | 'players'

export function SquadScreen({ game }: { game: GameResponse }) {
  const toast = useToast()
  const client = useQueryClient()
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const [search, setSearch] = useSearchParams()
  // `?player=` (a catalogue id) opens that footballer's sheet: where a milestone at full time or in the news leads.
  const [sheet, setSheet] = useState<Sheet>(() => {
    const card = game.cards.find(entry => entry.playerId === search.get('player'))
    return card ? { kind: 'card', cardId: card.id } : null
  })
  const [view, setView] = useState<View>(() => (['train', 'merge', 'players'].includes(search.get('view') ?? '') ? 'players' : 'lineup'))
  const initialFilter: SquadFilter = search.get('view') === 'train' ? 'train' : search.get('view') === 'merge' ? 'merge' : 'all'
  const first = search.get('first') === '1'
  const { state } = game.club
  const kit = kitOf(game)

  const squad = useMemo(() => squadCards(game, lookup, config), [game, lookup, config])
  const byId = useMemo(() => new Map(squad.map(entry => [entry.card.id, entry])), [squad])
  const pool = useMemo(() => squadPool(game.cards, lookup, config), [game.cards, lookup, config])
  const score = currentScore(game, lookup, config)
  const gap = score.slots.find(slot => slot.fit < 1)
  const rival = nextRival(game, config)
  // The player's own warm-up or the office assistant's, the bigger, as the server will play it.
  const warmup = matchWarmup(state, config, state.league.nextKickoffAt)
  const odds = matchOdds(sideOf(state.formation, score), rivalSide(rival), config, warmup)
  const bonus = albumPower(state, config)
  const fielded = state.lineup.map(id => (id ? byId.get(id)?.fielded ?? null : null))
  const { best, gain } = useBestFormation(game)

  // New signings since the squad was last looked at on this phone. Worked out once on arrival, then all marked seen.
  const [unseen] = useState(() => unseenCards(game.cards.map(card => card.id)))
  const cardIds = game.cards.map(card => card.id).join(',')
  useEffect(() => {
    markCardsSeen(cardIds ? cardIds.split(',') : [])
  }, [cardIds])

  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const lineup = useGameAction(
    (input: { formation: FormationId, lineup: Array<string | null>, saveAs?: string }) => gameApi.setLineup(input.formation, input.lineup, input.saveAs),
    (current, input) => ({ ...current, club: { ...current.club, state: { ...current.club.state, formation: input.formation, lineup: input.lineup } } }),
  )
  const sell = useGameAction((cardId: string) => gameApi.sell(cardId))
  const lock = useGameAction(
    (input: { cardId: string, locked: boolean }) => gameApi.lockCard(input.cardId, input.locked),
    (current, input) => ({ ...current, club: { ...current.club, state: { ...current.club.state, locked: input.locked ? [...current.club.state.locked, input.cardId] : current.club.state.locked.filter(id => id !== input.cardId) } } }),
  )
  const train = useGameAction((input: { cardId: string, pay: 'coins' | 'tokens', trained: number }) => gameApi.train(input.cardId, input.pay, input.trained))
  const merge = useGameAction((input: { cardId: string, stars: number | undefined }) => gameApi.upgrade(input.cardId, input.stars))
  const shirt = useGameAction(
    (input: { playerId: string, shirt: ShirtId | null }) => gameApi.setShirt(input.playerId, input.shirt),
    (current, input) => {
      const careers = current.club.state.careers
      const held = careers[input.playerId] ?? emptyCareer()
      return { ...current, club: { ...current.club, state: { ...current.club.state, careers: { ...careers, [input.playerId]: { ...held, shirt: input.shirt } } } } }
    },
  )
  const [merged, setMerged] = useState<MergeOutcome | null>(null)

  /** Merges a card's spare copies into its next star, then says what changed: the same card, before and after. */
  const doMerge = (cardId: string, after?: () => void) => {
    const before = game.cards.find(card => card.id === cardId)
    const player = before ? lookup(before.playerId) : undefined
    merge.mutate({ cardId, stars: before?.stars }, {
      onError,
      onSuccess: (response) => {
        after?.()
        const card = response.cards.find(entry => entry.id === cardId)
        if (player && before && card)
          setMerged({ player, before, after: card, inLineup: response.club.state.lineup.includes(card.id) })
      },
    })
  }

  const save = (formation: FormationId, ids: Array<string | null>) => lineup.mutate({ formation, lineup: ids }, { onError, onSuccess: (response) => {
    telemetry.track('squad_changed', { formation })
    trackClashReply(client, response.now)
  } })

  /** Puts a card in a slot. If it was already playing elsewhere, the two swap, and a toast says where each went. */
  const place = (slot: number, cardId: string | null) => {
    const roles = FORMATIONS[state.formation].roles
    const from = cardId ? state.lineup.indexOf(cardId) : -1
    if (from === slot) {
      setSheet(null)
      return
    }
    save(state.formation, placeIn(state.lineup, slot, cardId))
    setSheet(null)
    const moved = cardId ? byId.get(cardId) : undefined
    const out = state.lineup[slot] ? byId.get(state.lineup[slot]!) : undefined
    if (moved && from >= 0)
      toast.push(out ? `Swapped: ${shortName(moved.player.name)} to ${roles[slot]}, ${shortName(out.player.name)} to ${roles[from]}` : `${shortName(moved.player.name)} moved to ${roles[slot]}`, 'success')
  }

  const selected = sheet?.kind === 'card' ? byId.get(sheet.cardId) : undefined

  return (
    <div className="flex flex-col gap-4">
      {first
        ? (
            <section className="flex flex-col gap-2 border-2 border-primary bg-base-100 p-3" aria-label="Your squad">
              <h2 className="text-primary">Your squad</h2>
              <span className="text-lg">League matches kick off on their own every few hours and play themselves: the line-up you leave here is the one that plays.</span>
              <button type="button" className="btn btn-primary min-h-11 font-display text-xs" onClick={() => setSearch({}, { replace: true })}>Got it</button>
            </section>
          )
        : null}

      {view === 'lineup'
        ? (
            <>
              <div role="radiogroup" aria-label="Formation" className="grid grid-cols-5 gap-1.5">
                {FORMATION_IDS.map(formation => (
                  <button
                    key={formation}
                    type="button"
                    role="radio"
                    aria-checked={formation === state.formation}
                    className={`flex h-13 flex-col items-center justify-center leading-tight ${formation === state.formation ? 'bg-raised shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}
                    onClick={() => {
                      const picked = autoPick(formation, pool, config).ids
                      save(formation, picked.length === 5 ? picked : state.lineup)
                    }}
                  >
                    <span className="text-sm font-bold">{FORMATIONS[formation].name}</span>
                    <span className="text-xs text-muted">{formation}</span>
                  </button>
                ))}
              </div>

              <Matchup score={score} rival={rival} odds={odds} formation={state.formation} best={best} gain={gain} warmup={warmup} onSwitch={option => save(option.formation, option.ids)} onWhy={() => setSheet({ kind: 'why' })} />

              <LineupPitch formation={state.formation} lineup={state.lineup} byId={byId} score={score} kit={kit} legend={false} onSlot={slot => setSheet({ kind: 'slot', slot })} />

              {gap && requestsOpen(state, config) && (
                <Link className="btn btn-outline min-h-12 h-auto whitespace-normal" to={`/transfers?request=position&target=${gap.role}`}>
                  {`${gap.fit === 0 ? 'Empty position' : 'Playing out of position'} · Find a ${gap.role}`}
                </Link>
              )}
              <SavedSides
                game={game}
                busy={lineup.isPending}
                onLoad={save}
                onSave={saveAs => lineup.mutate({ formation: state.formation, lineup: state.lineup, saveAs }, { onError, onSuccess: () => toast.push(`${saveAs} saved.`, 'success') })}
              />

              <BottomActions>
                <div className="flex gap-2.5">
                  <button type="button" className="btn btn-accent h-12 flex-1 px-2" aria-label="Auto-pick best" onClick={() => save(state.formation, autoPick(state.formation, pool, config).ids)} disabled={pool.length === 0}>
                    Auto-pick
                  </button>
                  <button type="button" className="btn btn-outline h-12 flex-1 px-2" onClick={() => setSheet({ kind: 'side' })} disabled={pool.length === 0}>
                    Pick a side
                  </button>
                  <button type="button" className="btn btn-outline h-12 flex-1 px-2" data-hint="squad-players" onClick={() => setView('players')}>
                    {`Players (${squad.length})`}
                  </button>
                </div>
              </BottomActions>
            </>
          )
        : <PlayersView game={game} squad={squad} unseen={unseen} initialFilter={initialFilter} onOpen={cardId => setSheet({ kind: 'card', cardId })} onBack={() => setView('lineup')} />}

      <BottomSheet open={sheet?.kind === 'slot'} title={sheet?.kind === 'slot' ? `Pick a ${FORMATIONS[state.formation].roles[sheet.slot]}` : ''} onClose={() => setSheet(null)}>
        {sheet?.kind === 'slot'
          ? <SlotPicker formation={state.formation} lineup={state.lineup} slot={sheet.slot} squad={squad} byId={byId} bonus={bonus} kit={kit} onPlace={cardId => place(sheet.slot, cardId)} />
          : null}
      </BottomSheet>

      <BottomSheet open={sheet?.kind === 'why'} title={`Why ${score.overall}`} onClose={() => setSheet(null)}>
        {sheet?.kind === 'why' ? <WhyThisScore score={score} odds={odds} rival={rival} formation={state.formation} best={best} gain={gain} players={fielded} album={bonus} /> : null}
      </BottomSheet>

      <BottomSheet open={sheet?.kind === 'side'} title="Pick a side" onClose={() => setSheet(null)}>
        {sheet?.kind === 'side'
          ? (
              <SidePicker
                formation={state.formation}
                squad={squad}
                pool={pool}
                current={score}
                bonus={bonus}
                onPick={(ids) => {
                  save(state.formation, ids)
                  setSheet(null)
                }}
              />
            )
          : null}
      </BottomSheet>

      <BottomSheet open={Boolean(selected)} title={selected?.player.name ?? ''} onClose={() => setSheet(null)}>
        {selected
          ? (
              <CardSheet
                entry={selected}
                game={game}
                squad={squad}
                busy={train.isPending || sell.isPending || merge.isPending || lock.isPending}
                onTrain={pay => train.mutate({ cardId: selected.card.id, pay, trained: selected.card.trained }, { onError, onSuccess: () => toast.push(`${selected.player.name} trained: +1 rating`, 'success') })}
                onSell={() => sell.mutate(selected.card.id, { onError, onSuccess: () => setSheet(null) })}
                onMerge={() => doMerge(selected.card.id, () => setSheet(null))}
                onLock={locked => lock.mutate({ cardId: selected.card.id, locked }, { onError })}
                onShirt={worn => shirt.mutate({ playerId: selected.card.playerId, shirt: worn }, { onError })}
              />
            )
          : null}
      </BottomSheet>
      {merged ? <MergedPop outcome={merged} kit={kit} onClose={() => setMerged(null)} /> : null}
    </div>
  )
}
