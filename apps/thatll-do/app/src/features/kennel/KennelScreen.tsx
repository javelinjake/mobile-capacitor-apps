import type { DogCoat, DogId, Save } from '@ld/thatll-do-core'
import type { ShopPrices } from '@/lib/services/shop'
import { dogOf, DOGS, findDog, hasDog } from '@ld/thatll-do-core'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { DogMark } from '@/components/field/animals'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { PAINT } from '@/config/theme.config'
import { noAdsPlace } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'
import { shopMode, usePrices } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { useGoBack } from '@/lib/use-go-back'
import { usePurchase } from '@/lib/use-purchase'

/** What a dog costs, under its name. */
function termsFor({ id, how }: DogCoat, save: Save, prices: ShopPrices | undefined): string {
  if (hasDog(save, id))
    return 'Yours'
  switch (how.by) {
    case 'field':
      return `After field ${how.field}`
    case 'trials':
      return `Win ${how.wins} trials`
    case 'buying':
      return prices?.[how.product] ?? 'In the shop'
    default:
      return 'Yours'
  }
}

/** What to say about a dog that has to be earned. */
function earningWords({ name, how }: DogCoat, save: Save): string | undefined {
  if (how.by === 'field')
    return `${name} moves in when you’ve got the flock past field ${how.field}.`
  if (how.by === 'trials')
    return `${name}’s for winning ${how.wins} weekly trials. You’ve won ${save.trialsWon.length === 0 ? 'none yet' : `${save.trialsWon.length} so far`}.`
  return undefined
}

function BigPicture({ dog }: { dog: DogId }) {
  return (
    <svg viewBox="0 0 354 240" aria-hidden="true" className="block h-60 w-full rounded-[1.75rem] bg-grass short:h-40">
      <path d="M-300 200Q177 110 654 200V260H-300Z" fill={PAINT.stripe} />
      <DogMark dog={dog} x={177} y={112} size={2.3} />
    </svg>
  )
}

function DogTile({ dog, terms, isPicked, onPick }: { dog: DogCoat, terms: string, isPicked: boolean, onPick: () => void }) {
  return (
    <li>
      <button type="button" aria-pressed={isPicked} className="flex w-full flex-col items-center gap-0.5 text-center leading-tight" onClick={onPick}>
        <svg viewBox="-55 -50 110 112" aria-hidden="true" className={`block h-28 w-full rounded-3xl bg-base-100 ${isPicked ? 'ring-[5px] ring-ink' : ''}`}>
          <DogMark dog={dog.id} x={0} y={0} shadow="var(--color-quiet)" />
        </svg>
        <span className="mt-1.5 text-lg font-bold leading-none">{dog.name}</span>
        <span className="text-[1.0625rem] font-semibold leading-none">{terms}</span>
      </button>
    </li>
  )
}

function Buying({ dog, price }: { dog: DogCoat, price: string | undefined | null }) {
  const { isBusy, buyIt } = usePurchase({ thanks: `${dog.name}’s moved in.`, from: dog.id })
  const { how } = dog
  if (how.by !== 'buying')
    return null
  const words = price ? `Bring ${dog.name} home for ${price}` : price === undefined ? 'Asking the shop' : 'The shop isn’t answering'
  return <button type="button" className="btn btn-primary btn-main w-full px-3 text-xl" disabled={!price || isBusy} onClick={() => buyIt(how.product)}>{words}</button>
}

export function KennelScreen() {
  const save = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const prices = usePrices()
  const [picked, setPicked] = useState<DogId>(() => dogOf(save))
  const dog = findDog(picked)
  const isTheirs = hasDog(save, picked)
  const earning = isTheirs ? undefined : earningWords(dog, save)
  const product = dog.how.by === 'buying' && !isTheirs ? dog.how.product : undefined
  // Where nothing can be bought, a dog that has to be is not shown.
  const dogs = DOGS.filter(({ id, how }) => how.by !== 'buying' || shopMode() !== 'none' || hasDog(save, id))

  useEffect(() => {
    if (product)
      telemetry.track('buy_seen', { product, from: picked })
  }, [product, picked])

  function runWith() {
    game.change(now => ({ ...now, dog: picked }))
    goBack()
  }

  return (
    <Screen onBack={goBack} background="bg-quiet">
      <TitleBar title="Kennel" onBack={goBack} />
      <ScreenBody className="gap-4">
        <div className="shrink-0"><BigPicture dog={picked} /></div>
        <div>
          <h2 className="text-[1.6875rem] font-extrabold leading-tight">{dog.name}</h2>
          <p className="text-lg font-medium leading-snug">{product === 'mist' ? 'They all run the same. Mist comes with No ads as well.' : 'They all run the same. Pick a favourite.'}</p>
        </div>
        <ul className="grid grid-cols-3 gap-x-3 gap-y-3.5 px-1">
          {dogs.map(each => <DogTile key={each.id} dog={each} terms={termsFor(each, save, prices)} isPicked={each.id === picked} onPick={() => setPicked(each.id)} />)}
        </ul>
      </ScreenBody>
      <ScreenActions>
        {isTheirs ? <button type="button" className="btn btn-primary btn-main w-full" onClick={runWith}>{`Run with ${dog.name}`}</button> : null}
        {product ? <Buying key={picked} dog={dog} price={prices === undefined ? undefined : prices?.[product] ?? null} /> : null}
        {earning ? <p className="flex min-h-[3.875rem] items-center justify-center text-center text-lg font-semibold leading-snug">{earning}</p> : null}
        {product === 'mist' ? <button type="button" className="btn btn-plain self-center" onClick={() => void navigate(noAdsPlace('kennel'))}>See No ads</button> : null}
      </ScreenActions>
    </Screen>
  )
}
