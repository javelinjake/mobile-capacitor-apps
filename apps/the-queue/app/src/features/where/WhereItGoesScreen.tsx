import { PLACES, writeClaims, writePlaceLine } from '@ld/the-queue-core'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { game } from '@/lib/game/game'
import { useGoBack } from '@/lib/use-go-back'

/** One place on the way: filled in if it's behind them, white if they're there, and empty if it's still to come. */
function Stop({ place, here }: { place: number, here: number }) {
  const isLast = place === PLACES.length - 1
  const dot = place < here ? 'bg-ink' : place === here ? 'bg-white' : 'bg-queue'
  return (
    <li className="flex h-23 min-h-15 gap-3.5 last:h-auto last:min-h-0 last:shrink-0" aria-current={place === here ? 'step' : undefined}>
      <span aria-hidden="true" className="flex w-8.5 shrink-0 flex-col items-center">
        <span className={`h-8.5 w-8.5 shrink-0 rounded-full border-[6px] border-ink ${dot}`} />
        {isLast ? null : <span className={`w-1.5 flex-1 bg-ink ${place < here ? '' : 'opacity-30'}`} />}
      </span>
      <span className="pt-0.5">
        <span className={`block text-[1.375rem] leading-[1.15] ${place <= here ? 'font-black' : 'font-bold'}`}>{PLACES[place]!.name}</span>
        <span className="block text-[1.0625rem] font-semibold leading-[1.3]">{writePlaceLine(game.getView().save.queue, place)}</span>
      </span>
    </li>
  )
}

/** How far there is to go. The later places have their names, so there's something to want. */
export function WhereItGoesScreen() {
  const goBack = useGoBack()
  const { queue } = game.getView().save
  return (
    <Screen onBack={goBack}>
      <TitleBar title="Where it goes" onBack={goBack} />
      <ScreenBody className="justify-between gap-4 pt-4">
        {/* The stops close up on a shorter phone, so what people think it’s for is always in sight. */}
        <ol className="flex min-h-88 shrink flex-col">
          {PLACES.slice(1).map((place, index) => <Stop key={place.name} place={index + 1} here={queue.place} />)}
        </ol>
        <section className="flex shrink-0 flex-col gap-0.5 rounded-field bg-white px-4 py-3.5">
          <h2 className="text-base font-bold leading-[1.35]">What people think it’s for</h2>
          <p className="text-[1.3125rem] font-extrabold leading-[1.35]">{writeClaims(queue.rumours)}</p>
        </section>
      </ScreenBody>
      <div className="shrink-0 px-5 pb-5.5"><button type="button" className="btn btn-primary btn-main min-h-15.5 w-full text-[1.375rem]" onClick={goBack}>Back to the queue</button></div>
    </Screen>
  )
}
