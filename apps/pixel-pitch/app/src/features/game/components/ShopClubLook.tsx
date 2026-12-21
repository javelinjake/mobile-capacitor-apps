import type { GameResponse } from '@ld/pixel-pitch-core'
import { BASE_KITS, benchLimit, CREST_COUNT, energyBarAt, energyMax, wearableKits } from '@ld/pixel-pitch-core'
import { useState } from 'react'
import { telemetry } from '@/lib/telemetry/telemetry'
import { gameApi } from '../api/game-api'
import { kitOf } from '../lib/club'
import { markKitSeen, seenKits } from '../lib/seen-kits'
import { useServerNow } from '../lib/server-clock'
import { useGemConfirm } from '../lib/use-gem-confirm'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { Crest } from './sprites'
import { BenchBuyButton } from './squad/BenchBuyButton'

/** What gems buy, besides an extra arcade play and a warm-up retry (offered where they are used). */
export function GemShop({ game, onError }: { game: GameResponse, onError: (error: unknown) => void }) {
  const config = useGameConfig()
  const now = useServerNow(game)
  const { state } = game.club
  const refill = useGameAction(() => gameApi.refillEnergy())
  const gemConfirm = useGemConfirm(state.idle.gems)
  const energyFull = energyBarAt(state, config, now) >= energyMax(state, config)
  const benchMaxed = state.perks.benchBuys >= config.shop.benchSlotsMaxBuys
  const spent = (on: string, amount: number) => () => telemetry.track('gems_spent', { on, amount })

  return (
    <section className="flex flex-col gap-2" aria-label="Spend gems">
      <h2>Spend gems</h2>
      <div className="flex items-center justify-between gap-2 border-2 border-slate bg-base-100 p-3">
        <span className="flex flex-col">
          <span>Refill arcade energy</span>
          <span className="text-muted">{energyFull ? 'Your energy is full.' : `Back to ${energyMax(state, config)} plays now.`}</span>
        </span>
        <button type="button" className="btn btn-outline min-h-11" disabled={energyFull || refill.isPending} onClick={() => gemConfirm.ask({ gems: config.shop.gems.energyRefill, what: 'an energy refill', run: () => refill.mutate(undefined, { onSuccess: spent('energy', config.shop.gems.energyRefill), onError }) })}>
          {`${config.shop.gems.energyRefill} gems`}
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 border-2 border-slate bg-base-100 p-3">
        <span className="flex flex-col">
          <span>{`+${config.shop.benchSlotsEach} bench places`}</span>
          <span className="text-muted">{`Your bench holds ${benchLimit(state, config)}.${benchMaxed ? ' That is the most it can.' : ''}`}</span>
        </span>
        {/* The same button as by the squad and the packs: it asks before spending. */}
        {benchMaxed
          ? <button type="button" className="btn btn-outline min-h-11" disabled>{`${config.shop.gems.benchSlots} gems`}</button>
          : <BenchBuyButton game={game} className="btn btn-outline min-h-11 shrink-0" label={`${config.shop.gems.benchSlots} gems`} onBought={spent('bench', config.shop.gems.benchSlots)} />}
      </div>
      {gemConfirm.dialog}
    </section>
  )
}

/**
 * Kits and crest. Base kits are free to own; premium kits are bought once with gems; changing costs gems unless the
 * Licence is held. A swatch or crest only chooses: the gems are spent on the button under it, which shows the price
 * and says why when there are not enough, so a curious tap never costs anything.
 */
export function ClubLook({ game, onError, initialKit }: { game: GameResponse, onError: (error: unknown) => void, initialKit?: string }) {
  const config = useGameConfig()
  const { state } = game.club
  const [kitPrimary, kitSecondary] = kitOf(game)
  // null: nothing chosen yet, so the kit being worn shows as chosen (and stays so after a change or a new kit).
  // A kit named on the way in ("Wear it now" on a Pass reward) starts chosen.
  const [kitChoice, setKitChoice] = useState<string | null>(initialKit ?? null)
  const [crest, setCrest] = useState(game.club.crest)
  // Kits won or bought that this device has not shown yet: NEW until tapped. Read once, so the tag stays while here.
  const [seen] = useState(seenKits)
  const [tapped, setTapped] = useState<ReadonlySet<string>>(() => new Set())
  const change = useGameAction((input: { kitId?: string, crest?: number }) => gameApi.changeIdentity(input))
  const buyKit = useGameAction((kitId: string) => gameApi.buyKit(kitId))
  const gemConfirm = useGemConfirm(state.idle.gems)
  const fee = state.perks.licence ? 0 : config.shop.gems.identityChange
  const feeText = fee === 0 ? 'Free with the Licence' : `${fee} gems`
  const short = state.idle.gems < fee
  const shortText = `You need ${fee} gems to change it. You have ${state.idle.gems}.`
  const owned = wearableKits(state, config)
  const forSale = config.cosmetics.kits.filter(kit => !state.kits.includes(kit.id))
  const wearing = (primary: string, secondary: string) => primary === kitPrimary && secondary === kitSecondary
  const chosenKit = owned.find(kit => kit.id === kitChoice) ?? owned.find(kit => wearing(kit.primary, kit.secondary))
  const kitIsWorn = !chosenKit || wearing(chosenKit.primary, chosenKit.secondary)
  const busy = change.isPending || buyKit.isPending
  // A kit already being worn (just bought, say) is not news.
  const isNew = (id: string) => {
    const kit = owned.find(entry => entry.id === id)
    return state.kits.includes(id) && !seen.has(id) && !tapped.has(id) && !(kit && wearing(kit.primary, kit.secondary))
  }

  return (
    <section className="flex flex-col gap-3" aria-label="Club look">
      <div className="flex items-baseline justify-between">
        <h2>Club look</h2>
        <span className="text-muted">{`Change: ${feeText}`}</span>
      </div>

      {/* Each kit with its name, so a kit won in the League Pass is known by what it is called. */}
      <div className="grid grid-cols-4 gap-2" aria-label="Your kits">
        {owned.map(kit => (
          <button
            key={kit.id}
            type="button"
            aria-label={isNew(kit.id) ? `${kit.name}, new` : kit.name}
            aria-pressed={kit.id === chosenKit?.id}
            className="relative flex min-w-0 flex-col items-stretch gap-1"
            onClick={() => {
              setKitChoice(kit.id)
              markKitSeen(kit.id)
              setTapped(current => new Set([...current, kit.id]))
            }}
          >
            <span className={`flex h-11 border-2 ${kit.id === chosenKit?.id ? 'border-primary' : 'border-base-300'}`}>
              <span className="flex-1" style={{ background: kit.primary }} />
              <span className="flex-1" style={{ background: kit.secondary }} />
            </span>
            <span className={`line-clamp-2 text-center text-xs leading-tight ${kit.id === chosenKit?.id ? 'text-primary' : 'text-muted'}`}>{kit.name}</span>
            {isNew(kit.id) ? <span className="absolute -top-1.5 -right-1 bg-warning px-1 font-display text-[0.55rem] text-warning-content" aria-hidden="true">NEW</span> : null}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-outline min-h-11"
        disabled={busy || kitIsWorn || short}
        onClick={() => chosenKit && gemConfirm.ask({ gems: fee, what: `wearing ${chosenKit.name}`, run: () => change.mutate({ kitId: chosenKit.id }, {
          onSuccess: () => {
            setKitChoice(null)
            if (fee > 0)
              telemetry.track('gems_spent', { on: 'kit-change', amount: fee })
          },
          onError,
        }) })}
      >
        {kitIsWorn ? `You are wearing ${chosenKit?.name ?? 'this kit'}` : `Wear ${chosenKit?.name ?? 'this kit'} · ${feeText}`}
      </button>
      {!kitIsWorn && short ? <span className="text-muted">{shortText}</span> : null}

      {forSale.length > 0
        ? (
            <ul className="flex flex-col gap-2" aria-label="Premium kits">
              {forSale.map(kit => (
                <li key={kit.id} className="flex items-center gap-3 border-2 border-slate bg-base-100 p-2">
                  <span className="flex h-11 w-16 shrink-0 border-2 border-base-300" aria-hidden="true">
                    <span className="flex-1" style={{ background: kit.primary }} />
                    <span className="flex-1" style={{ background: kit.secondary }} />
                  </span>
                  <span className="flex-1">{kit.name}</span>
                  {kit.gems === null
                    ? <span className="text-muted">League Pass reward</span>
                    : (
                        <button type="button" className="btn btn-outline min-h-11" disabled={busy || state.idle.gems < kit.gems} onClick={() => gemConfirm.ask({ gems: kit.gems ?? 0, what: `the ${kit.name} kit`, note: 'It is yours to wear whenever you like.', run: () => buyKit.mutate(kit.id, { onSuccess: () => telemetry.track('gems_spent', { on: 'kit', amount: kit.gems ?? 0 }), onError }) })}>
                          {`${kit.gems} gems`}
                        </button>
                      )}
                </li>
              ))}
            </ul>
          )
        : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1">Crest</legend>
        {/* Six across keeps every crest at least 44 px wide on a 360 px phone. */}
        <div className="grid grid-cols-6 gap-1">
          {Array.from({ length: CREST_COUNT }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Crest ${index + 1}`}
              aria-pressed={index === crest}
              className={`flex min-h-11 min-w-11 items-center justify-center border-2 ${index === crest ? 'border-primary bg-base-300' : 'border-transparent'}`}
              onClick={() => setCrest(index)}
            >
              <Crest crest={index} kit={[kitPrimary, kitSecondary]} scale={2} />
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-outline min-h-11" disabled={busy || crest === game.club.crest || short} onClick={() => gemConfirm.ask({ gems: fee, what: 'a new crest', run: () => change.mutate({ crest }, { onSuccess: () => fee > 0 && telemetry.track('gems_spent', { on: 'crest-change', amount: fee }), onError }) })}>
          {crest === game.club.crest ? 'This is your crest' : `Change crest · ${feeText}`}
        </button>
        {crest !== game.club.crest && short ? <span className="text-muted">{shortText}</span> : null}
      </fieldset>
      <span className="sr-only">{`${BASE_KITS.length} kits are free to wear.`}</span>
      {gemConfirm.dialog}
    </section>
  )
}
