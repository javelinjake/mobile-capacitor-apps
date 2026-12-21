import type { GameResponse, OwnedCard, PackDecision, PackSource, Player } from '@ld/pixel-pitch-core'
import type { RevealPhase } from '../lib/pack-reveal-store'
import type { CardTag } from './PlayerCard'
import { BottomSheet } from '@ld/mobile-ui'
import { benchCount, benchLimit, copiesToUpgrade, FORMATIONS, lineupForMatch, PACK_CHANGED, planSignings, positionFit, toFielded, upgradeDelta } from '@ld/pixel-pitch-core'
import { useDialogFocus, useReducedEffects } from '@ld/react-utils'
import { useToast } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { buzz, tick } from '@/lib/haptics/haptics'
import { play } from '@/lib/sound/sound'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { art } from '../lib/art'
import { kitOf } from '../lib/club'
import { revealKey, usePackReveal } from '../lib/pack-reveal-store'
import { packArt, RARITY_LABEL, RARITY_TEXT } from '../lib/packs'
import { refusalCode } from '../lib/refused'
import { useGameAction } from '../mutations/use-game-action'
import { gameKeys } from '../queries/game.keys'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { PackPicture } from './PackPicture'
import { PackSigningRow } from './PackSigningRow'
import { CardBack, PlayerCard } from './PlayerCard'
import { Icon } from './sprites'
import { BenchBuyButton } from './squad/BenchBuyButton'
import { MakeRoom } from './squad/MakeRoom'

type Phase = RevealPhase

/** A one-star, untrained card of a player, as a pack signs them: what they would play at. */
const fresh = (player: Player): OwnedCard => ({ id: 'candidate', playerId: player.id, stars: 1, trained: 0, copies: 0 })

/** The packs that wait in the club to be opened one after another, and what the buttons call them. */
export type NextPack = 'shelf' | 'star'
const NEXT_PACK_NAME: Record<NextPack, string> = { shelf: 'Club pack', star: 'Star pack' }

/** The shop's player offers: bought with coins or tokens, their players shown before paying. */
const isOffer = (source: PackSource) => source === 'buy' || source === 'arcade' || source === 'pro'

/**
 * The pack opening: tear the pack, turn each card over, then sign or sell. The three players were rolled by the
 * server when the pack was opened, so leaving halfway only pauses it: the pack is still waiting next time, and the
 * opening comes back where it was (the store keeps the phase and the player's choices).
 *
 * A player the club already has is signed as a spare copy on their card and always fits. A new player needs a bench
 * place: when there is no room, places can be bought or made here, over the pack, without leaving it.
 *
 * It opens the moment the player asks for a pack (`source`), with the pack wobbling while the server rolls it, so the
 * tap gets an answer at once. The cards are drawn out of sight while the pack is still shut, so each face is ready
 * when it turns over. Motion is eased, not stepped, and only the card moves between players.
 *
 * A player offer (the shop's three named players, `packOffer`) is not torn open: the player saw who was in it before
 * paying, so it goes straight to signing them, face up.
 */
export function PackReveal({ game, source, quick = false, onClose, onNext }: { game: GameResponse, source?: PackSource, quick?: boolean, onClose: () => void, onNext?: (next: NextPack) => void }) {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const toast = useToast()
  const reduced = useReducedEffects()
  const dialog = useRef<HTMLDivElement>(null)
  // Focus and Tab stay in the reveal. Escape does nothing: leaving goes through Later or Done, which keep the cards.
  useDialogFocus(true, dialog, () => {})
  const pending = game.club.state.pendingPack
  const offer = isOffer(pending?.source ?? source ?? 'shelf')
  const key = pending ? revealKey(game.club.id, pending.no) : null
  const saved = usePackReveal(store => (key && store.progress?.key === key ? store.progress : null))
  const { save, clear } = usePackReveal.getState()
  // Open all: every card face up at once, then straight on to the next pack. Coming back: where the player left it.
  const [phase, setPhase] = useState<Phase>(() => saved?.phase ?? (quick || offer ? 'decide' : 'rip'))
  const [tearing, setTearing] = useState(false)
  const [index, setIndex] = useState(() => saved?.index ?? 0)
  const [flipped, setFlipped] = useState(() => saved?.flipped ?? false)
  const [choices, setChoices] = useState<Array<'sign' | 'sell'> | null>(() => saved?.choices ?? null)
  const [making, setMaking] = useState(false)
  // The choices go with the pack they were made for, so they can never be applied to another one.
  const decide = useGameAction((choice: PackDecision) => gameApi.decidePack(choice))
  const client = useQueryClient()
  // A different pack arrived while this one was open (decided and replaced on another device): start it afresh, so
  // the choices made for the last one are not shown, or sent, for this one.
  const [shownKey, setShownKey] = useState(key)
  if (key !== shownKey) {
    setShownKey(key)
    if (shownKey !== null) {
      setPhase(saved?.phase ?? (quick || offer ? 'decide' : 'rip'))
      setIndex(saved?.index ?? 0)
      setFlipped(saved?.flipped ?? false)
      setChoices(saved?.choices ?? null)
    }
  }

  const players = useMemo(() => (pending?.playerIds ?? []).flatMap(id => lookup(id) ?? []), [pending, lookup])
  /** A key for each card in the pack: the same player can come twice, so each is counted. */
  const slots = useMemo(() => players.map((player, at) => ({ player, at, key: `${player.id}:${players.slice(0, at).filter(other => other.id === player.id).length}` })), [players])
  const kit = kitOf(game)
  const { state } = game.club

  // Keep the opening's place, so leaving the screen (the back button, the app in the background) loses nothing.
  useEffect(() => {
    if (key && players.length > 0)
      save({ key, phase, index, flipped, choices: choices && choices.length === players.length ? choices : null, open: true })
  }, [key, phase, index, flipped, choices, players.length, save])

  // Whether the club already has each player (a copy), else what they would do for the lineup, with the words for it:
  // the tag on the card is a picture, so the line under it says what it means.
  const notes = useMemo<Array<{ tag: CardTag, note: string | null }>>(() => {
    const lineup = lineupForMatch(state, game.cards, lookup, config)
    const surname = (name: string) => name.split(' ').at(-1) ?? name
    return players.map((player) => {
      if (game.cards.some(card => card.playerId === player.id))
        return { tag: 'dupe', note: `+1 copy of ${surname(player.name)}` }
      const candidate = toFielded(fresh(player), player, config)
      const upgrade = upgradeDelta(lineup.formation, lineup.players, candidate, config)
      if (upgrade.delta > 0.05) {
        const replaced = upgrade.slot === null ? null : lineup.names?.[upgrade.slot]
        if (upgrade.slot === null || !replaced)
          return { tag: 'upgrade', note: 'Fills an empty place in your lineup' }
        // A lower-rated player can still lift the lineup, by linking with more of the starters (their nation or album
        // team): say so, because "better than" a higher-rated player reads as a mistake.
        const role = FORMATIONS[lineup.formation].roles[upgrade.slot]
        const out = lineup.players[upgrade.slot]
        const byChemistry = out ? candidate.rating * positionFit(candidate, role) <= out.rating * positionFit(out, role) : false
        return { tag: 'upgrade', note: byChemistry ? `Chemistry: lifts your lineup in for ${surname(replaced)}` : `Better than ${surname(replaced)} in your lineup` }
      }
      return state.album.collected.includes(player.id) ? { tag: null, note: null } : { tag: 'new', note: 'New player for your album' }
    })
  }, [players, state, game.cards, lookup, config])
  const tags = notes.map(entry => entry.tag)

  // Your best player now in each new player's position, to compare against.
  const bestAt = useMemo(() => players.map((player) => {
    let best: { name: string, rating: number } | null = null
    for (const card of game.cards) {
      const owned = lookup(card.playerId)
      if (!owned || owned.position !== player.position)
        continue
      const rating = toFielded(card, owned, config).rating
      if (!best || rating > best.rating)
        best = { name: owned.name, rating }
    }
    return best
  }), [players, game.cards, lookup, config])

  const bench = benchLimit(state, config)
  const ids = useMemo(() => players.map(player => player.id), [players])
  const planFor = (decisions: Array<'sign' | 'sell'>) => planSignings(game.cards, state.lineup, ids, decisions, bench)
  // Sign every copy (they always fit), then the new players that help most, while there is room: an upgrade first,
  // then someone not seen before, then the highest rated. The rest are sold.
  const defaults = useMemo(() => {
    const owned = new Set(game.cards.map(card => card.playerId))
    const decisions = ids.map((id): 'sign' | 'sell' => (owned.has(id) ? 'sign' : 'sell'))
    const priority = players
      .map((player, position) => ({ position, keep: (tags[position] === 'upgrade' ? 2 : tags[position] === 'new' ? 1 : 0) * 1000 + toFielded(fresh(player), player, config).rating }))
      .filter(entry => decisions[entry.position] === 'sell')
      .sort((a, b) => b.keep - a.keep)
    for (const { position } of priority) {
      const trial = decisions.map((choice, at) => (at === position ? 'sign' : choice))
      if (planSignings(game.cards, state.lineup, ids, trial, bench).fits)
        decisions[position] = 'sign'
    }
    return decisions
  }, [game.cards, state.lineup, ids, players, tags, bench, config])
  const decisions = choices && choices.length === players.length ? choices : defaults
  const plan = planFor(decisions)
  const sellTotal = decisions.reduce((sum, choice, position) => sum + (choice === 'sell' ? config.cards.sellValue[players[position].rarity] : 0), 0)
  const overfull = !plan.fits
  const tight = planFor(ids.map(() => 'sign')).places > plan.room
  // One tap for the whole pack: the suggestion above, everyone (when they all fit), or no one. A choice that is the
  // same as the suggestion is not offered twice.
  const same = (a: ReadonlyArray<'sign' | 'sell'>, b: ReadonlyArray<'sign' | 'sell'>) => a.every((choice, at) => choice === b[at])
  const presets = [
    { label: 'Suggested', decisions: defaults },
    { label: 'Sign all', decisions: ids.map((): 'sign' | 'sell' => 'sign') },
    { label: 'Sell all', decisions: ids.map((): 'sign' | 'sell' => 'sell') },
  ].filter((preset, at) => at === 0 || !same(preset.decisions, defaults))
  const suggestedSigns = defaults.filter(choice => choice === 'sign').length
  /**
   * The packs still to open once this one is decided, by kind: the same kind as this one first, so Done after a Club
   * pack opens another Club pack, never a Star pack the player was keeping. Each button names the pack it opens.
   */
  const left: Record<NextPack, number> = { shelf: state.idle.shelfPacks, star: state.starPacks }
  const nextPacks = (pending?.source === 'star' ? ['star', 'shelf'] as const : ['shelf', 'star'] as const).filter(kind => left[kind] > 0)
  const nextLabel = (kind: NextPack, first: boolean) => (first ? `Done · next ${NEXT_PACK_NAME[kind]} (${left[kind]} left)` : `Done · a ${NEXT_PACK_NAME[kind]} instead (${left[kind]})`)
  const decideThen = (next: NextPack | null) => {
    if (!pending)
      return
    decide.mutate({ packNo: pending.no, playerIds: pending.playerIds, decisions }, {
      onSuccess: () => {
        clear()
        onClose()
        if (next && onNext)
          onNext(next)
      },
      onError: (error) => {
        // Decided elsewhere and replaced by another pack: nothing was changed. Fetch the pack waiting now and close,
        // so the next choice is made looking at it.
        if (refusalCode(error) === PACK_CHANGED) {
          clear()
          void client.invalidateQueries({ queryKey: gameKeys.club() })
          toast.push(formatError(error), 'info')
          onClose()
          return
        }
        toast.push(formatError(error), 'error')
      },
    })
  }

  /** What a signed copy does for its card: the copies it would have, against the next star. */
  const copyLine = (position: number) => {
    const card = game.cards.find(entry => entry.playerId === ids[position])
    const earlier = ids.slice(0, position).filter((id, at) => id === ids[position] && plan.outcomes[at] !== 'sell').length
    if (!card) {
      return earlier > 0 ? '+1 copy of the new card' : null
    }
    if (card.stars >= config.cards.maxStars)
      return '+1 copy (top stars: adds to the sell value)'
    const have = card.copies + earlier + 1
    const need = copiesToUpgrade(card.stars, config)
    return have >= need ? `+1 copy: ready to merge into ${'★'.repeat(card.stars + 1)}!` : `+1 copy: ${have}/${need} to ${'★'.repeat(card.stars + 1)}`
  }

  /**
   * Copies set to be sold that would have counted: a copy that makes its card ready to merge, or leaves it one short.
   * Said before the pack is decided, so a copy is not sold by accident (Sell all sells copies too).
   */
  const copyLosses = decisions.flatMap((choice, position) => {
    const card = choice === 'sell' ? game.cards.find(entry => entry.playerId === ids[position]) : undefined
    if (!card || card.stars >= config.cards.maxStars)
      return []
    const short = copiesToUpgrade(card.stars, config) - card.copies - 1
    return short <= 1 ? [`${players[position].name} (${short <= 0 ? 'would be ready to merge' : 'would be one copy short'})`] : []
  })

  const ready = Boolean(pending) && players.length > 0
  // Until the server has rolled the pack (or after deciding, while the next one is on its way), the pack waits shut.
  const shown: Phase = ready ? phase : 'rip'
  const packSource = pending?.source ?? source ?? 'shelf'
  const player = players[index]
  const tear = () => {
    if (!ready)
      return
    if (reduced) {
      setPhase('reveal')
      return
    }
    play('pack_rip')
    tick('medium')
    setTearing(true)
    setTimeout(() => setPhase('reveal'), 380)
  }
  const next = () => {
    if (index + 1 < players.length) {
      setIndex(index + 1)
      setFlipped(false)
    }
    else {
      setPhase('decide')
    }
  }

  return (
    <div ref={dialog} tabIndex={-1} className="fixed inset-0 z-40 flex flex-col items-center bg-base-300" role="dialog" aria-modal="true" aria-label="Open pack" style={{ paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}>
      <div className="flex min-h-0 w-full max-w-sm flex-1 flex-col items-center justify-center-safe gap-4 overflow-y-auto p-4">
        {/* The three cards, drawn out of sight while the pack is shut, so each face is ready when it turns. */}
        {ready && shown === 'rip'
          ? (
              <div className="pointer-events-none fixed -left-[9999px] opacity-0" aria-hidden="true">
                {slots.map(({ player: entry, key: slot }) => <PlayerCard key={slot} player={entry} rating={toFielded(fresh(entry), entry, config).rating} kit={kit} scale={4} />)}
                <CardBack scale={4} />
              </div>
            )
          : null}

        {shown === 'rip' && offer
          ? <span className="text-muted" role="status">Signing your players…</span>
          : null}

        {shown === 'rip' && !offer
          ? (
              <>
                <h2 className="text-primary">{packSource === 'star' ? 'Star pack' : 'Pack'}</h2>
                <button
                  type="button"
                  className="relative"
                  style={{ width: 40 * 5, height: 52 * 5 }}
                  onClick={tear}
                  disabled={!ready}
                  data-hint="reveal-next"
                  data-hint-step
                  aria-label="Tear open the pack"
                >
                  {/* The picture wobbles, not the button, so the button stays still to tap. */}
                  <span className="absolute inset-0" style={{ animation: tearing || reduced ? 'none' : `pp-wobble ${ready ? '1.4s' : '0.6s'} ease-in-out infinite` }}>
                    <PackPicture tier={state.league.tier} source={packSource} config={config} scale={5} part="bottom" className="absolute left-0 bottom-0" style={{ animation: tearing ? 'pp-tear-bottom 380ms cubic-bezier(.4,0,1,1) forwards' : undefined }} />
                    <img src={art(packArt(state.league.tier, packSource, config).replace('.png', '_top.png'))} alt="" className="pixel absolute left-0 top-0" style={{ width: 40 * 5, height: 10 * 5, animation: tearing ? 'pp-tear-top 380ms cubic-bezier(.2,.8,.3,1) forwards' : undefined }} />
                  </span>
                </button>
                <span className="text-muted">{ready ? 'Tap the pack to open it' : 'Opening…'}</span>
              </>
            )
          : null}

        {shown === 'reveal'
          ? (
              <>
                <span className="text-muted tabular-nums">{`Player ${index + 1} of ${players.length}`}</span>
                <button
                  key={index}
                  type="button"
                  data-hint="reveal-next"
                  data-hint-step
                  className="pp-flip"
                  style={{ animation: reduced ? undefined : 'pp-card-in 300ms cubic-bezier(.2,.8,.2,1)' }}
                  onClick={() => {
                    if (flipped) {
                      next()
                      return
                    }
                    play('card_flip')
                    play(player.rarity === 'legend' ? 'reveal_legend' : player.rarity === 'star' ? 'reveal_star' : player.rarity === 'pro' ? 'reveal_pro' : 'reveal_common', 0.8)
                    if (player.rarity === 'legend' || player.rarity === 'star')
                      buzz('success')
                    setFlipped(true)
                  }}
                  aria-label={flipped ? 'Next player' : 'Turn the card over'}
                >
                  <div className="pp-flip-inner" data-flipped={flipped} style={reduced ? { transition: 'none' } : undefined}>
                    <div className="pp-flip-face"><CardBack scale={4} /></div>
                    <div className="pp-flip-face pp-flip-back"><PlayerCard player={player} rating={toFielded(fresh(player), player, config).rating} kit={kit} scale={4} tag={tags[index]} /></div>
                  </div>
                </button>
                {flipped
                  ? (
                      <div className="flex flex-col items-center gap-1" style={{ animation: reduced ? undefined : 'pp-rise 260ms ease-out' }}>
                        <span className={`font-display text-xs ${RARITY_TEXT[player.rarity]}`}>{RARITY_LABEL[player.rarity].toUpperCase()}</span>
                        <span className="text-xl">{player.name}</span>
                        {notes[index].note ? <span className={tags[index] === 'new' ? 'text-muted' : 'text-success'}>{notes[index].note}</span> : null}
                        {pending?.guaranteed[index] ? <span className="text-muted">The Star guarantee</span> : null}
                        <button type="button" className="btn btn-primary mt-2 min-h-11 w-48 font-display text-xs" onClick={next}>{index + 1 < players.length ? 'Next' : 'Sign or sell'}</button>
                        {index + 1 < players.length ? <button type="button" className="btn btn-ghost min-h-11 w-48" onClick={() => setPhase('decide')}>Reveal all</button> : null}
                      </div>
                    )
                  : (
                      <>
                        <span className="text-muted">Tap the card to turn it over</span>
                        <button type="button" className="btn btn-ghost min-h-11 w-48" onClick={() => setPhase('decide')}>Reveal all</button>
                      </>
                    )}
              </>
            )
          : null}

        {shown === 'decide'
          ? (
              <>
                <h2>Your new players</h2>
                <div className="flex w-full flex-col items-center gap-2">
                  <div className="join w-full max-w-sm" role="radiogroup" aria-label="The whole pack">
                    {presets.map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        role="radio"
                        aria-checked={same(decisions, preset.decisions)}
                        className={`btn join-item btn-sm min-h-11 flex-1 ${same(decisions, preset.decisions) ? 'btn-primary' : 'btn-outline'}`}
                        disabled={preset.label === 'Sign all' && !planFor(preset.decisions).fits}
                        onClick={() => setChoices(preset.decisions)}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-center text-sm text-muted">
                    {suggestedSigns === ids.length
                      ? 'Suggested: sign them all. They fit on your bench.'
                      : suggestedSigns === 0
                        ? 'Suggested: sell them all. Your bench has no room for new players.'
                        : `Suggested: sign the ${suggestedSigns} who help most. Your bench has no room for the rest, so they are sold.`}
                  </span>
                  {copyLosses.length > 0
                    ? <span className="text-center text-sm text-warning">{`Selling a copy of ${copyLosses.join(' and ')}. A copy takes no bench place: sign it to keep it.`}</span>
                    : null}
                </div>
                <PackSigningRow
                  slots={slots.map(({ player: entry, at: position, key: slot }) => {
                    const copy = decisions[position] === 'sign' ? copyLine(position) : null
                    const upgrade = tags[position] === 'upgrade' ? notes[position].note : null
                    const best = bestAt[position]
                    return {
                      key: slot,
                      player: entry,
                      rating: toFielded(fresh(entry), entry, config).rating,
                      tag: tags[position],
                      line: copy ?? upgrade ?? (best ? `Your best ${entry.position}: ${best.rating}` : `Your first ${entry.position}`),
                      good: Boolean(copy) || tags[position] === 'upgrade',
                      choice: decisions[position],
                      sellValue: config.cards.sellValue[entry.rarity],
                    }
                  })}
                  kit={kit}
                  reduced={reduced}
                  onChoose={(position, choice) => setChoices(decisions.map((current, at) => (at === position ? choice : current)))}
                />
                <span className="text-center text-muted">New players join your bench. Copies of a player you have merge into stars.</span>
                <div className="flex flex-col items-center gap-1 text-lg">
                  <span className={overfull ? 'text-error' : ''}>{`Bench after signing: ${benchCount(game.cards, state.lineup) + plan.places}/${bench}`}</span>
                  <span>
                    <Icon path="icons/currency_coin.png" />
                    {` +${sellTotal} coins from sales`}
                  </span>
                  {overfull ? <span className="text-center text-error" role="alert">{`Room for ${Math.max(0, plan.room)} more new ${plan.room === 1 ? 'player' : 'players'}. Sell one, or make room.`}</span> : null}
                </div>
                {tight
                  ? (
                      <div className="flex w-full flex-col gap-2" aria-label="Bench full">
                        {/* Selling is free, so it comes first; gems are the fallback, not the obvious tap. */}
                        <button type="button" className="btn btn-accent min-h-11 w-full" onClick={() => setMaking(true)}>Make room: sell bench players</button>
                        <BenchBuyButton game={game} className="btn btn-outline min-h-11 w-full" />
                      </div>
                    )
                  : null}
              </>
            )
          : null}
      </div>
      <div className="flex w-full max-w-sm flex-col gap-2 border-t border-base-content/10 p-4">
        {shown === 'decide'
          ? (
              <>
                {/* Open all goes straight on to the next pack; one at a time, Done stops and the next is a choice. */}
                <button
                  type="button"
                  className="btn btn-primary min-h-12 w-full font-display text-xs"
                  disabled={overfull || decide.isPending}
                  data-sound="sign"
                  data-hint="sign-confirm"
                  data-hint-step
                  onClick={() => decideThen(quick ? nextPacks[0] ?? null : null)}
                >
                  {decide.isPending ? 'Saving…' : quick && onNext && nextPacks[0] ? nextLabel(nextPacks[0], true) : 'Done'}
                </button>
                {onNext && !quick
                  ? nextPacks.map((kind, at) => (
                      <button
                        key={kind}
                        type="button"
                        className="btn btn-outline min-h-12 w-full"
                        disabled={overfull || decide.isPending}
                        data-sound="sign"
                        onClick={() => decideThen(kind)}
                      >
                        {nextLabel(kind, at === 0)}
                      </button>
                    ))
                  : null}
              </>
            )
          : (
              <button
                type="button"
                className="btn btn-ghost min-h-11"
                onClick={() => {
                  if (key)
                    usePackReveal.getState().close(key)
                  onClose()
                }}
              >
                Later
              </button>
            )}
      </div>
      <BottomSheet open={making} title="Make room on the bench" onClose={() => setMaking(false)}>
        <MakeRoom game={game} onDone={() => setMaking(false)} />
      </BottomSheet>
    </div>
  )
}
