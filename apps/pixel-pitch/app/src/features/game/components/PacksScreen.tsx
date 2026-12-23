import type { GameResponse, PackSource, Position } from '@ld/pixel-pitch-core'
import { benchCount, benchLimit, canUpgrade } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { art } from '../lib/art'
import { revealKey, usePackReveal } from '../lib/pack-reveal-store'
import { packArt } from '../lib/packs'
import { useServerNow } from '../lib/server-clock'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { AdRewardButton } from './AdRewardButton'
import { Countdown } from './Countdown'
import { OddsButton, PackOdds } from './PackOdds'
import { PackPicture } from './PackPicture'
import { PackReveal } from './PackReveal'
import { BoughtPacks } from './packs/BoughtPacks'
import { BenchBuyButton } from './squad/BenchBuyButton'

/** The pack shelf, the other ways to get packs, the odds, and the opening itself. */
export function PacksScreen({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const { state } = game.club
  const [showOdds, setShowOdds] = useState(false)
  const now = useServerNow(game)

  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const open = useGameAction((source: 'shelf' | 'star') => gameApi.openPack(source))
  const buy = useGameAction((shown: string[]) => gameApi.buyPack(shown))
  const freePack = useGameAction(() => gameApi.claimFreePack())
  const arcade = useGameAction(({ position, shown }: { position: Position, shown: string[] }) => gameApi.arcadePack(position, shown))
  const pro = useGameAction((shown: string[]) => gameApi.buyProPack(shown))

  const capacity = state.idle.hasPass ? config.shelf.capacityWithPass : config.shelf.capacity
  const packs = state.idle.shelfPacks
  const nextPackAt = state.idle.shelfClockAt + config.shelf.intervalMinutes * 60_000
  const waiting = state.pendingPack !== null
  const busy = open.isPending || buy.isPending || arcade.isPending || pro.isPending
  const readyToMerge = game.cards.filter(card => canUpgrade(card, config)).length
  const room = benchLimit(state, config) - benchCount(game.cards, state.lineup)
  // The opening the player left half done (the back button, the app sent to the background) comes back as it was.
  const leftOpen = usePackReveal(store => Boolean(state.pendingPack && store.progress?.open && store.progress.key === revealKey(game.club.id, state.pendingPack.no)))
  // A pack already waiting opens at once when sent here to open one.
  const [revealing, setRevealing] = useState(() => waiting && (leftOpen || new URLSearchParams(window.location.search).has('open')))
  // The pack the player has just asked for: the opening shows at once, with the pack shut until the server answers.
  const [opening, setOpening] = useState<PackSource | null>(null)
  // Open all: each pack shows its three players face up at once, and Done opens the next.
  const [all, setAll] = useState(false)
  // Later while the pack is still on its way closes the opening for good: the server's answer must not open it again.
  // The pack waits, and the banner above offers it.
  const dismissed = useRef(false)
  const reveal = {
    onSuccess: (response: GameResponse) => {
      telemetry.track('pack_opened', { source: response.club.state.pendingPack?.source ?? 'unknown' })
      if (!dismissed.current)
        setRevealing(true)
    },
    onError: (error: unknown) => {
      setOpening(null)
      onError(error)
    },
  }
  /** Shows the opening straight away, then asks the server for the pack. */
  const start = (source: PackSource, ask: () => void) => {
    dismissed.current = false
    setOpening(source)
    ask()
  }

  // The pack pictures are fetched before they are needed, so the opening never waits on them.
  useEffect(() => {
    for (const from of ['shelf', 'star', 'arcade'] as const) {
      for (const half of ['_top.png', '_bottom.png'])
        new Image().src = art(packArt(state.league.tier, from, config).replace('.png', half))
    }
  }, [state.league.tier, config])

  // Sent here to open one (the daily free pack, Open packs after a claim): start the opening straight away.
  const [search, setSearch] = useSearchParams()
  const autoOpened = useRef(false)
  const { mutate: openPack } = open
  useEffect(() => {
    const asked = search.get('open')
    if (!asked || autoOpened.current)
      return
    autoOpened.current = true
    setSearch({}, { replace: true })
    // `?open=star` (a gift with a Star pack in it) opens a Star pack. Otherwise the shelf first: the daily pack tile sends
    // the player here with the free pack just put on the shelf, so that one opens, not a Star pack they were keeping.
    const from = asked === 'star' ? (state.starPacks > 0 ? 'star' : 'shelf') : (packs > 0 ? 'shelf' : 'star')
    if (!waiting && (state.starPacks > 0 || packs > 0)) {
      openPack(from, { onSuccess: () => {
        if (!dismissed.current)
          setRevealing(true)
      }, onError: error => toast.push(formatError(error), 'error') })
    }
  }, [search, setSearch, waiting, state.starPacks, packs, openPack, toast])

  return (
    <div className="flex flex-col gap-3">
      {waiting
        ? (
            <section className="flex items-center gap-3 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]">
              <span className="flex-1 text-lg font-bold text-primary">A pack is waiting for you</span>
              <button type="button" className="btn btn-primary min-h-12 px-5" data-hint="open-pending" onClick={() => setRevealing(true)}>Open it</button>
            </section>
          )
        : null}

      {/* What the packs just opened made possible comes first, not under every shop on the page. */}
      {readyToMerge > 0
        ? (
            <Link to="/squad?view=merge" data-hint="merge-link" className="flex items-center gap-3 bg-base-100 px-3 py-2.5 shadow-[inset_0_0_0_3px_var(--color-accent)]">
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{`${readyToMerge} ${readyToMerge === 1 ? 'player' : 'players'} ready to merge`}</span>
                <span className="block text-sm text-muted">A star higher: rating, and a skill from ★★★</span>
              </span>
              <span className="btn btn-accent btn-sm min-h-11 px-4">Merge</span>
            </Link>
          )
        : null}

      {!state.daily.freePackClaimed
        ? (
            <section className="flex items-center gap-3.5 bg-base-100 px-3.5 py-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Daily free pack">
              <PackPicture tier={state.league.tier} config={config} scale={1} />
              <div className="min-w-0 flex-1">
                <div className="pp-label">Daily free pack</div>
                <div className="text-xl font-bold text-primary">Ready to open</div>
                <div className="text-sm text-muted">{`${config.shelf.playersPerPack} players · a new one every day`}</div>
              </div>
              <button
                type="button"
                className="btn btn-primary h-13 w-21 shrink-0 text-lg"
                aria-label="Open your free pack"
                disabled={waiting || busy || freePack.isPending}
                onClick={() => start('shelf', () => freePack.mutate(undefined, { onSuccess: () => open.mutate('shelf', reveal), onError: reveal.onError }))}
              >
                Open
              </button>
            </section>
          )
        : null}

      {room < config.shelf.playersPerPack && !waiting
        ? (
            <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-warning)]" aria-label="Bench nearly full">
              <span className="font-bold text-warning">{room <= 0 ? 'Your bench is full' : `Room for ${room} more on the bench`}</span>
              <span className="text-sm text-muted">New players need a bench place. Copies of players you already have always fit, so you can still open packs.</span>
              <div className="flex flex-wrap gap-2">
                <Link to="/squad?view=players" className="btn btn-outline btn-sm min-h-11">Manage squad</Link>
                <BenchBuyButton game={game} />
              </div>
            </section>
          )
        : null}

      <section className="flex flex-col gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Your packs">
        <div className="flex items-baseline justify-between">
          <span className="pp-label">Your packs</span>
          <span className="flex items-center gap-2">
            <span className="text-sm text-muted">{`${packs + state.starPacks} to open`}</span>
            <OddsButton onOpen={() => setShowOdds(true)} />
          </span>
        </div>

        <div className="flex items-center gap-3">
          <PackPicture tier={state.league.tier} config={config} scale={1.25} />
          <div className="min-w-0 flex-1">
            <div className="font-bold">Club packs</div>
            {/* Free and reward packs go on past the limit; only the clock stops there. */}
            <div className="text-lg" aria-label={packs > capacity ? `${packs} packs` : `${packs} of ${capacity} packs`}>{packs > capacity ? `${packs} on the shelf` : `${packs} of ${capacity} on the shelf`}</div>
            <div className="text-sm text-muted">
              {packs >= capacity
                ? 'Full. Open one to start the clock again.'
                : (
                    <>
                      {'A new one in '}
                      <span className="text-primary"><Countdown to={nextPackAt} now={now} /></span>
                    </>
                  )}
            </div>
          </div>
          <button
            type="button"
            className={`btn h-12 w-24 shrink-0 ${state.daily.freePackClaimed ? 'btn-primary' : 'btn-outline'}`}
            data-hint="open-pack"
            aria-label="Open a pack"
            disabled={packs < 1 || waiting || busy}
            onClick={() => start('shelf', () => {
              setAll(false)
              open.mutate('shelf', reveal)
            })}
          >
            {packs < 1 ? 'None' : 'Open'}
          </button>
        </div>
        <ul className="grid grid-cols-10 gap-1" aria-hidden="true">
          {Array.from({ length: capacity }, (_, slot) => (
            <li key={slot} className={`h-3 ${slot < packs ? 'bg-primary' : 'bg-base-200 shadow-[inset_0_0_0_1px_var(--color-slate)]'}`} />
          ))}
        </ul>
        <AdRewardButton game={game} reward="pack" label="A pack now" />

        {state.starPacks > 0
          ? (
              <div className="flex items-center gap-3 border-t-2 border-slate pt-3">
                <PackPicture tier={state.league.tier} source="star" config={config} scale={1.25} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{`Star packs × ${state.starPacks}`}</div>
                  <div className="text-sm text-muted">A Star or better in every one</div>
                </div>
                <button type="button" className="btn btn-accent h-12 w-24 shrink-0" aria-label={`Open a Star pack (${state.starPacks})`} disabled={waiting || busy} onClick={() => start('star', () => open.mutate('star', reveal))}>
                  Open
                </button>
              </div>
            )
          : null}

        {packs + state.starPacks > 1
          ? (
              <button
                type="button"
                className="btn btn-outline min-h-12"
                disabled={waiting || busy}
                onClick={() => {
                  setAll(true)
                  const first = state.starPacks > 0 ? 'star' : 'shelf'
                  start(first, () => open.mutate(first, reveal))
                }}
              >
                {`Open all (${packs + state.starPacks})`}
              </button>
            )
          : null}
      </section>

      <BoughtPacks
        game={game}
        disabled={waiting || busy}
        onBuy={(kind, shown, chosen) => start(kind, () => {
          setAll(false)
          if (kind === 'buy')
            buy.mutate(shown, reveal)
          else if (kind === 'pro')
            pro.mutate(shown, reveal)
          else
            arcade.mutate({ position: chosen ?? 'FWD', shown }, reveal)
        })}
      />

      {/* The transfer list sells named players, not packs: it has a page of its own. */}
      <Link to="/transfers" data-hint="transfers-link" className="flex items-center gap-3 bg-base-100 px-3 py-2.5 shadow-[inset_0_0_0_2px_var(--color-slate)]">
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Transfer list</span>
          <span className="block text-sm text-muted">Named players for your club, new every day</span>
        </span>
        <span className="btn btn-outline btn-sm min-h-11 px-4">Open ›</span>
      </Link>

      <PackOdds open={showOdds} onClose={() => setShowOdds(false)} tier={state.league.tier} pity={state.pity} config={config} />

      {(revealing && waiting) || opening
        ? (
            <PackReveal
              // A new pack is a fresh opening; the same pack keeps its place.
              key={state.packsOpened}
              game={game}
              source={opening ?? undefined}
              quick={all}
              onClose={() => {
                dismissed.current = true
                setRevealing(false)
                setOpening(null)
              }}
              // Straight on to the pack the player picked (Open all: the same kind as the last one, then the other).
              onNext={next => start(next, () => open.mutate(next, reveal))}
            />
          )
        : null}
    </div>
  )
}
