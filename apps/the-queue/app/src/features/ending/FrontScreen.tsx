import { sayDuration } from '@ld/the-queue-core'
import { Door, Person } from '@/components/Person'
import { Screen } from '@/components/Screen'
import { game, useQueue } from '@/lib/game/game'
import { Heading } from './Heading'

/** You, alone, at the front of it. */
export function FrontScreen() {
  const played = useQueue(queue => sayDuration(queue.played))
  return (
    <Screen>
      <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full overflow-visible" role="img" aria-label="You, alone, at the front of the queue. The door is open and it’s dark inside.">
        <path d="M96 560L-34 1048H424L294 560Z" className="fill-white" />
        <Door x={195} y={560} scale={3.1} isOpen />
        <path d="M-400 563H790" className="stroke-ink" strokeWidth="8" />
        <Person x={195} y={742} scale={3.1} look="apron" />
      </svg>
      <main className="z-10 flex min-h-0 flex-1 flex-col justify-between px-5 pb-5.5" style={{ paddingTop: 'calc(var(--safe-top) + clamp(1rem, 4.7dvh, 2.5rem))' }}>
        <div>
          <Heading className="text-5xl font-black leading-[.92] tracking-[-0.045em]">You’re next</Heading>
          <p className="pt-2.5 text-lg font-semibold leading-[1.35] text-balance">{`${played}. All 70 million are behind you.`}</p>
        </div>
        <button type="button" className="btn btn-primary btn-main w-full text-[1.6875rem]" onClick={() => game.goOn('next', 'dark')}>Go in</button>
      </main>
    </Screen>
  )
}
