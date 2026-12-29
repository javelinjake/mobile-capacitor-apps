import { placeAt, RUMOUR, rumourHere, RUMOURS, worth, writeTimes } from '@ld/the-queue-core'
import { useEffect } from 'react'
import { Navigate } from 'react-router'
import { Screen, ScreenBody } from '@/components/Screen'
import { game, useQueue } from '@/lib/game/game'
import { HOME } from '@/lib/places'
import { count } from '@/lib/services/counts'
import { useGoBack } from '@/lib/use-go-back'
import { Photo } from './Photo'

/** The one big choice, in the evening paper. It says exactly what they'll lose. The queue waits while it's being read. */
export function RumourScreen() {
  const goBack = useGoBack()
  const id = useQueue(rumourHere)
  const place = useQueue(queue => queue.place)
  const times = useQueue(queue => writeTimes(worth(queue)))
  useEffect(() => game.cover(), [])

  // It has been spread, or the queue has moved on without it.
  if (!id)
    return <Navigate to={HOME} replace />

  const { headline, story } = RUMOURS[id]
  const backTo = placeAt(place).peopleInWords.replace(' people', '')
  const isWorthWaitingFor = times !== writeTimes(RUMOUR.most)
  return (
    <Screen isDark onBack={goBack}>
      <ScreenBody className="justify-between gap-6 text-white short:justify-start">
        <article className="lands flex min-h-0 shrink -rotate-[1.5deg] flex-col bg-white p-5 pt-4.5 text-ink" style={{ marginTop: 'calc(var(--safe-top) + clamp(1rem, 7dvh, 3.75rem))' }}>
          <header className="flex shrink-0 items-baseline justify-between border-b-[5px] border-ink pb-2">
            <p className="text-2xl font-black leading-none">The Evening Wait</p>
            <p className="font-bold">20p</p>
          </header>
          <h1 className="shrink-0 py-3 text-[min(2.8125rem,11.6vw)] font-black leading-[.95] short:text-[min(2.25rem,9.6vw)] tracking-[-0.04em]">{headline}</h1>
          {/* On a shorter phone the photo gives up its sky first, so the words underneath are never hidden. */}
          <div className="aspect-[31/15] min-h-22 shrink short:hidden"><Photo /></div>
          <p className="shrink-0 pt-3 text-lg font-medium leading-[1.4]">{story}</p>
        </article>
        <div className="shrink-0">
          <h2 className="text-3xl font-black leading-[1.1] text-queue">A new rumour</h2>
          <p className="pt-2 text-[1.1875rem] font-medium leading-[1.4]">
            {`The queue drops back to ${backTo}. After that, people arrive ${times} times faster, for good.`}
            {isWorthWaitingFor ? ' Wait, and it’ll be worth more.' : null}
          </p>
        </div>
      </ScreenBody>
      <div className="flex shrink-0 flex-col gap-2.5 px-5 pb-3.5">
        <button
          type="button"
          className="btn btn-accent btn-main"
          onClick={() => {
            game.spread()
            goBack()
          }}
        >
          Spread it
        </button>
        <button
          type="button"
          className="btn bg-dusk text-white"
          onClick={() => {
            count({ name: 'rumour_spread', rumour: 'not yet' })
            goBack()
          }}
        >
          Not yet
        </button>
      </div>
    </Screen>
  )
}
