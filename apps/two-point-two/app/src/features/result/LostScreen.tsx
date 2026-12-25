import type { CarId, Lost } from '@ld/two-point-two-core'
import type { ReactNode } from 'react'
import { lineFor, LOST_LINES } from '@ld/two-point-two-core'
import { Car, GROUND, PitRoad, PitWall } from '@/components/car/Car'
import { Wheel } from '@/components/car/Wheel'
import { Actions, Screen } from '@/components/Screen'
import { earlyWords, lostWords, timeWords } from '@/lib/words'

const ROAD = 300

/** The car going off without a wheel, and the wheel going off without a car. */
function Runaway({ car }: { car: CarId }) {
  return (
    <svg viewBox="0 92 390 292" preserveAspectRatio="xMidYMax meet" overflow="visible" className="absolute inset-0 h-full w-full" role="img" aria-label="The car pulling away with its back corner on the ground, and a wheel rolling off down the pit lane">
      <PitWall from={-400} to={800} height={ROAD} />
      <PitRoad from={-400} to={800} y={ROAD} depth={400} />
      <g transform={`translate(116 ${ROAD - GROUND * 0.98}) scale(0.98)`}><Car car={car} hasLostWheel /></g>
      <path d="M212 280l-26 14M224 292l-18 10" className="stroke-tar" strokeWidth="5" strokeLinecap="round" />
      <path d="M196 298q8 -10 18 -12" className="stroke-pink" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M250 300q20 -40 34 -56" className="stroke-tar" strokeWidth="5" strokeDasharray="4 12" fill="none" strokeLinecap="round" />
      <g transform="translate(330 236)"><g className="roll-off"><Wheel radius={60} nut="grey" /></g></g>
      <g transform="translate(346 114)">
        <g className="nut-pop">
          <circle r="7" className="fill-lime stroke-tar" strokeWidth="3" />
          <path d="M-10 18l-6 18M4 20v20" className="stroke-tar" strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
}

/** The jack came down too early. It is still the go, and it is still funny. */
export function LostScreen({ lost, best, isWhole = true, car, onBack, children }: {
  lost: Lost
  best?: number
  /** False for practising the drop, where the time it would have been says nothing. */
  isWhole?: boolean
  car: CarId
  onBack: () => void
  children: ReactNode
}) {
  return (
    <Screen onBack={onBack}>
      <div className="relative min-h-[9rem] flex-1 overflow-hidden">
        <Runaway car={car} />
        <h1 className="absolute left-5 right-5 text-[2.625rem] leading-none short:text-[2rem]" style={{ top: 'calc(var(--safe-top) + 1.5rem)' }}>That’s your wheel</h1>
      </div>
      <main className="relative flex shrink-0 flex-col gap-2 bg-white px-5 pt-6 short:pt-4">
        <h2 className="text-[1.5625rem] leading-[1.15]">{`You dropped the jack ${earlyWords(lost.early)} early`}</h2>
        <p className="text-lg leading-snug">{`${lostWords(lost)} ${lineFor(LOST_LINES, lost.would)}`}</p>
        {isWhole
          ? (
              <div className="mt-3 flex items-center justify-between rounded-box bg-pit px-4 py-3 short:mt-1">
                <p className="text-lg font-semibold">Would have been</p>
                <span className={`figure text-3xl ${best === undefined || lost.would < best ? 'text-best' : ''}`}>{timeWords(lost.would)}</span>
              </div>
            )
          : null}
      </main>
      <Actions className="bg-white pt-4">{children}</Actions>
    </Screen>
  )
}
