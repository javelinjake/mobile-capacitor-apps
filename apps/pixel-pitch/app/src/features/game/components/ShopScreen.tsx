import type { GameResponse } from '@ld/pixel-pitch-core'
import { canBuy, seasonDaysLeft } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { WaitingCount } from '@/components/layout/GameChrome'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { claimable } from '../lib/claimable'
import { useServerNow } from '../lib/server-clock'
import { storeMode } from '../lib/store'
import { useRestore } from '../mutations/use-store'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { LegalLinks } from './LegalLinks'
import { RewardText } from './RewardText'
import { GemPacks, PricesFailed } from './ShopBuy'
import { ClubLook, GemShop } from './ShopClubLook'
import { Icon } from './sprites'
import { useShopBuy } from './use-shop-buy'

const MODE = storeMode()

/**
 * The shop. Everything on sale is shown, with its price, before it is bought. Money never buys a pack: it buys gems,
 * the League Pass, the Chairman's Licence and the starter offer, and gems buy time, room and looks. Coins and tokens,
 * some of which purchases give, can open packs, so the footer says so and points at the odds.
 */
export function ShopScreen({ game, from }: { game: GameResponse, from: string }) {
  const config = useGameConfig()
  const toast = useToast()
  const { data: catalogue } = useCatalogue()
  const { state } = game.club
  const now = useServerNow(game)
  const passWaiting = claimable(game, config, catalogue ?? []).pass
  const { buyButton, sheet, pricesFailed, retryPrices } = useShopBuy()
  const restore = useRestore()
  const onError = (error: unknown) => toast.push(formatError(error), 'error')

  useEffect(() => {
    telemetry.track('shop_viewed', { from })
  }, [from])

  const products = config.shop.products
  const starter = products.find(product => product.kind === 'starter')
  const pass = products.find(product => product.kind === 'pass')
  const licence = products.find(product => product.kind === 'licence')
  const gemPacks = products.filter(product => product.kind === 'gems')
  const daysLeft = seasonDaysLeft(now, config)

  return (
    <div className="flex flex-col gap-4">
      <section className="flex items-center justify-between border-2 border-slate bg-base-100 p-3 text-lg" aria-label="Your gems">
        <span className="flex items-center gap-1">
          <Icon path="icons/currency_gem.png" label="Gems" />
          <span className="tabular-nums">{`${state.idle.gems} gems`}</span>
        </span>
        <span className="text-muted">{`+${state.idle.hasPass ? config.daily.gemsWithPass : config.daily.gems} free every day`}</span>
      </section>

      {MODE === 'unavailable'
        ? <p className="border-2 border-warning bg-base-100 p-3">Purchases are made in the Pixel Pitch app for iPhone and Android. Anything you buy there shows up here too.</p>
        : null}
      {MODE === 'pretend'
        ? <p className="border-2 border-info bg-base-100 p-3 text-muted">Playtest build: purchases are pretend and cost nothing.</p>
        : null}
      {pricesFailed ? <PricesFailed onRetry={retryPrices} /> : null}

      {starter && canBuy(state, starter, config, now)
        ? (
            <section className="flex flex-col gap-2 border-2 border-warning bg-base-100 p-3" aria-label="Starter offer">
              <div className="flex items-baseline justify-between">
                <h2 className="text-warning">{starter.title}</h2>
                <span className="text-muted">Once only</span>
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-lg">
                {starter.rewards.map(reward => <li key={reward.kind}><RewardText reward={reward} /></li>)}
              </ul>
              <span className="text-muted">The Star Signing lets you pick one of three named Star players. You see all three before you choose.</span>
              {buyButton(starter)}
            </section>
          )
        : null}

      {pass
        ? (
            <section className="flex flex-col gap-2 border-2 border-primary bg-base-100 p-3" aria-label="League Pass">
              <div className="flex items-baseline justify-between">
                <h2 className="text-primary">{pass.title}</h2>
                <span className="text-muted">{`This season: ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}</span>
              </div>
              <ul className="flex list-disc flex-col gap-1 pl-5">
                <li>The premium track: a reward on every tier, two Star Signings and the season's two kits</li>
                <li>{`${config.daily.gemsWithPass} gems a day instead of ${config.daily.gems}`}</li>
                <li>{`A bigger shelf (${config.shelf.capacityWithPass} packs), ${config.cabinets.energy.maxWithPass} arcade energy, and ${config.stadium.capHoursWithPass}-hour stadium and tray`}</li>
                <li>Every ad reward with no ad to watch</li>
                <li>Keep a broken login streak for free</li>
                <li>Every premium tier you have already reached unlocks at once</li>
              </ul>
              {state.idle.hasPass
                ? <span className="text-success">Active for this season. It ends with the season and does not renew.</span>
                : (
                    <>
                      {/* Both stores want the length and the renewal terms shown before the purchase, not after. */}
                      <span className="text-muted">{`Lasts until this season ends (${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}). One payment, does not renew.`}</span>
                      {buyButton(pass)}
                    </>
                  )}
              <Link to="/pass" className="btn btn-ghost min-h-11">
                <WaitingCount count={passWaiting} label={`${passWaiting} ${passWaiting === 1 ? 'reward' : 'rewards'} to claim`} />
                See every tier ›
              </Link>
            </section>
          )
        : null}

      {licence
        ? (
            <section className="flex flex-col gap-2 border-2 border-slate bg-base-100 p-3" aria-label="Chairman's Licence">
              <div className="flex items-baseline justify-between">
                <h2>{licence.title}</h2>
                <span className="text-muted">Yours for good</span>
              </div>
              <ul className="flex list-disc flex-col gap-1 pl-5">
                <li>{`${config.shop.licenceBenchSlots} more places on the bench`}</li>
                <li>Change your kit and crest whenever you like, free</li>
                <li>Supports a one-person studio</li>
              </ul>
              {state.perks.licence ? <span className="text-success">You hold the Licence. Thank you.</span> : buyButton(licence)}
            </section>
          )
        : null}

      <GemPacks packs={gemPacks} buyButton={product => buyButton(product)} />

      <GemShop game={game} onError={onError} />
      <ClubLook game={game} onError={onError} />

      <section className="flex flex-col gap-2 border-t-2 border-base-300 pt-3" aria-label="Purchases">
        {MODE === 'store'
          ? (
              <button type="button" className="btn btn-outline min-h-11" disabled={restore.isPending} onClick={() => restore.mutate(undefined, { onSuccess: () => toast.push('Purchases checked. Anything you bought is back in your club.', 'success'), onError })}>
                Restore purchases
              </button>
            )
          : null}
        <span className="text-muted">
          {'Prices include VAT. Packs are never sold for money. Coins and tokens, including any from a purchase, can open packs: '}
          <Link to="/packs" className="link">the odds are on the Packs screen</Link>
          . Gems are spent on the things listed in this shop and nothing else.
        </span>
        <LegalLinks />
      </section>
      {sheet}
    </div>
  )
}
